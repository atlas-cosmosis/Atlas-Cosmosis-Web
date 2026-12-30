#!/usr/bin/env python3
"""Verify the assembled Pages artifact and exercise its expedition install journeys."""
import argparse
import hashlib
import io
import json
import re
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def safe_path(path):
    return bool(path) and not re.search(r"[\\:\x00-\x1f]", path) and all(
        part not in {"", ".", ".."} for part in path.split("/")
    )


EMBEDDED_MANIFEST = re.compile(
    rb"""<script\b[^>]*\bid=["']atlas-manifest-v2["'][^>]*>(.*?)</script\s*>""",
    re.DOTALL | re.IGNORECASE,
)


def verify_package(manifest, files, read, label):
    games = set()
    require(set(files) == set(manifest["files"]), f"{label}: payload inventory mismatch")
    for name, pin in manifest["files"].items():
        require(safe_path(name), f"{label}: invalid inventory path {name}")
        data = read(name)
        require(len(data) == pin["size"] and digest(data) == pin["sha256"],
                f"{label}: invalid pin for {name}")
    for edition in manifest["editions"]:
        require(edition["entry"] in files and edition["index"] in files,
                f"{label}: missing edition entry or index")
        embedded = EMBEDDED_MANIFEST.findall(read(edition["entry"]))
        require(len(embedded) == 1, f"{label}: expected one embedded manifest in {edition['entry']}")
        book = json.loads(embedded[0])
        require(book["id"] == edition["id"] and len(book["pages"]) == edition["lessons"],
                f"{label}: course ID or lesson count differs from package manifest")
        for game in book.get("customGames", []):
            require(game["entry"] in files, f"{label}: missing game {game['entry']}")
            preview = game.get("preview")
            if preview and not preview.startswith("data:"):
                prefix = f"Expeditions/{manifest['directory']}/"
                require(preview.removeprefix(prefix) in files,
                        f"{label}: missing preview for {game['id']}")
            games.add(f"{manifest['id']}:{game['id']}")
    return games


def verify_site(site):
    release = read_json(site / "Release.json")
    shell_bytes = (site / "shell.json").read_bytes()
    shell = json.loads(shell_bytes)
    require(all(name in shell["files"] for name in ("Atlas.html", "index.html")), "Missing shell entry")
    for name, (size, sha) in shell["files"].items():
        require(safe_path(name), f"Unsafe shell path {name}")
        data = (site / name).read_bytes()
        require(len(data) == size and digest(data) == sha, f"Shell pin mismatch: {name}")
    bundled = []
    for path in sorted((site / "Expeditions").glob("*/Package.json")):
        folder = path.parent
        files = {p.relative_to(folder).as_posix() for p in folder.rglob("*") if p.is_file() and p != path}
        manifest = read_json(path)
        games = verify_package(manifest, files, lambda name: (folder / name).read_bytes(), folder.name)
        bundled.append((manifest, games))
    print(f"Host {release['build']} | shell {shell['build']} | inventory SHA-256 {digest(shell_bytes)}", flush=True)


    return bundled


def verify_archive(station, item):
    name = item["file"]
    require(safe_path(name) and PurePosixPath(name).parent.as_posix() == "packages/expeditions",
            f"Invalid catalogue package path: {name}")
    if item.get("parts"):
        chunks = []
        for index, part in enumerate(item["parts"], start=1):
            part_path = part["file"]
            require(safe_path(part_path), f"{item['id']}: invalid part path")
            chunk = (station / part_path).read_bytes()
            require(len(chunk) == part["bytes"] and digest(chunk) == part["sha256"],
                    f"{item['id']}: download part {index} size or SHA-256 mismatch")
            chunks.append(chunk)
        data = b"".join(chunks)
        # Supply Station assembles these verified parts into the advertised ZIP
        # before the browser hands it to the host. Mirror that handoff in the
        # staged checkout so the browser journey exercises the exact archive.
        assembled_path = station / name
        assembled_path.write_bytes(data)
        archive = io.BytesIO(data)
        source = "verified multipart download"
    else:
        archive = station / name
        data = archive.read_bytes()
        source = "catalogue ZIP"
    require(len(data) == item["bytes"] and digest(data) == item["sha256"],
            f"{item['id']}: {source} size or SHA-256 mismatch")
    with ZipFile(archive) as package:
        paths = [i.filename for i in package.infolist() if not i.is_dir()]
        require(all(safe_path(p) for p in paths) and len({p.lower() for p in paths}) == len(paths),
                f"{name}: unsafe or duplicate ZIP path")
        manifests = [p for p in paths if p.split("/")[-1] == "Package.json"]
        require(len(manifests) == 1, f"{name}: expected one Package.json")
        manifest_path = manifests[0]
        root = manifest_path.removesuffix("Package.json")
        manifest = json.loads(package.read(manifest_path))
        require(manifest["id"].lower() == item["id"] and manifest["version"] == item["version"],
                f"{name}: package ID or version differs from catalogue")
        if item.get("official") is True:
            require(manifest["kind"] in {"official", "official-legacy"}, f"{name}: wrong package kind")
        require(root and all(p.startswith(root) for p in paths), f"{name}: files outside package root")
        files = {p[len(root):] for p in paths if p != manifest_path}
        games = verify_package(manifest, files, lambda p: package.read(root + p), name)
        # Reading each pinned file also checks its ZIP CRC.
    print(f"Verified {manifest['id']} {manifest['version']} via {source} | {len(data)} bytes | {digest(data)}", flush=True)
    return station / name, manifest, games


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def no_horizontal_overflow(scope, label):
    overflow = scope.locator("html").evaluate("(el) => el.scrollWidth > innerWidth + 2")
    require(not overflow, f"{label}: horizontal overflow")


def complete_setup(page):
    access = page.locator("[data-access-online]:visible").first
    if access.count():
        access.click()
    setup = page.locator("[data-custom-ui]:visible")
    setup.click()
    for key, value in (("volume", "0"), ("fxVolume", "21"), ("narrationVolume", "62")):
        page.locator(f".setupLevel [data-option={key}]").fill(value)
        expect(page.locator(f".setupLevel [data-option={key}]+output")).to_have_text(value + "%")
    page.locator('.setupOptions [data-option="immersive"]').uncheck()
    page.locator('.setupOptions [data-option="motion"]').uncheck()
    page.locator("[data-save]:visible").click()
    page.get_by_role("button", name="Let me explore").click()


def host_navigation(page):
    radio = page.locator(".quickRadioTrigger:visible").first
    radio.click()
    expect(radio).to_have_attribute("aria-expanded", "true")
    page.get_by_role("button", name="Open full radio player").click()
    page.locator(".playerPanel [data-act=close]").click()
    page.locator("#settingsTop:visible").click()
    page.locator("#closeModal:visible").click()
    page.locator(".navigatorUi button:visible").filter(has_text="Expeditions").first.click()
    page.wait_for_function("()=>view==='home'")
    require(not page.locator("main[inert], dialog[open]").count(), "Modal left Navigator locked")


VIEWPORTS = [(390, 844), (844, 390), (768, 1024), (1024, 600), (1366, 768)]


def exercise_editions_and_games(page, manifest, expected_games):
    for width, height in VIEWPORTS:
        page.set_viewport_size({"width": width, "height": height})
        no_horizontal_overflow(page, "Host")
        for edition in manifest["editions"]:
            page.evaluate("id=>launch(id)", edition["id"])
            frame = page.frame_locator("#expedition")
            title = frame.locator("main h1").first
            expect(title).to_be_visible()
            no_horizontal_overflow(frame, edition["id"])
            page.locator("#returnFlight").evaluate("(el)=>el.click()")
            page.wait_for_function("()=>!active")
    games = page.evaluate("id=>getCustomGamesList().filter(g=>g.book.systemId===id).map(g=>g.id)", manifest["id"])
    require(expected_games and set(games) == expected_games,
            f"{manifest['id']}: expected exclusive games {sorted(expected_games)}, got {sorted(games)}")
    page.evaluate("navigate('arcade')")
    page.locator("#poolSaveBtn:visible").click()
    game_failures = []
    for game in games:
        stage = "open cabinet"
        try:
            page.evaluate("navigate('arcade')")
            page.locator(f'[data-custom="{game}"]:visible').first.click()
            stage = "wait for game"
            frame = page.frame_locator("#customFrame")
            page.locator("#exclusiveLoadingMask").wait_for(state="detached")
            briefing = frame.locator("#missionBrief #missionBriefStart:visible")
            if briefing.count():
                stage = "start mission from briefing"
                briefing.click()
            stage = "exit game"
            exit_button = frame.get_by_role(
                "button", name=re.compile(r"\b(exit|back to arcade|return to arcade|leave mission)\b", re.I),
            ).and_(frame.locator("button:visible")).first
            expect(exit_button).to_be_visible()
            exit_button.click()
            page.locator("#customFrame").wait_for(state="detached")
        except Exception as error:
            game_failures.append(game)
            print(f"Game FAIL {game} ({stage}): {str(error).splitlines()[0]}", flush=True)
            # Recover the test page so another failed cabinet can also be reported.
            page.evaluate("()=>{if(!document.getElementById('modal').hidden)closeModal()}")
    require(not game_failures, "Game failures: " + ", ".join(game_failures))
    return games


def exercise_bundled(browser, url, manifest, expected_games):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(url)
        complete_setup(page)
        games = exercise_editions_and_games(page, manifest, expected_games)
        require(not errors, "Browser page errors: " + " | ".join(errors))
        print(f"Browser PASS bundled {manifest['id']}: {len(VIEWPORTS)} sizes, {len(games)} game exits", flush=True)
    finally:
        context.close()


def exercise_item(browser, url, item, archive, manifest, expected_games, truncate):
    errors = []
    cors = {"access-control-allow-origin": "*"}
    attempts = 0
    part_attempts = {}

    def package_response(route):
        nonlocal attempts
        attempts += 1
        if truncate and attempts == 1:
            with archive.open("rb") as stream:
                route.fulfill(body=stream.read(item["bytes"] // 2), headers=cors)
        else:
            route.fulfill(path=archive, headers=cors)

    def part_response(route, part):
        key = part["file"]
        part_attempts[key] = part_attempts.get(key, 0) + 1
        part_file = archive.parents[2] / key
        first_part = item.get("parts", [{}])[0].get("file")
        if truncate and key == first_part and part_attempts[key] == 1:
            with part_file.open("rb") as stream:
                route.fulfill(body=stream.read(part["bytes"] // 2), headers=cors)
        else:
            route.fulfill(path=part_file, headers=cors)

    context = None
    try:
        def launch_supply_page():
            ctx = browser.new_context(viewport=dict(width=VIEWPORTS[0][0], height=VIEWPORTS[0][1]))
            p = ctx.new_page()
            p.set_default_timeout(20000)
            p.on("pageerror", lambda error: errors.append(str(error)))
            p.route("**/Supply-Station/catalog.json*", lambda route: route.fulfill(
                json={"schemaVersion": 1, "items": [item]}, headers=cors))
            p.route("**/Supply-Station/" + item["file"] + "*", package_response)
            for part in item.get("parts", []):
                p.route("**/Supply-Station/" + part["file"] + "*",
                        lambda route, request, record=part: part_response(route, record))
            p.goto(url)
            complete_setup(p)
            host_navigation(p)
            p.evaluate("navigate('hub')")
            p.locator('.navigatorUi [data-visit="supply"]:visible').click()
            p.locator("[data-browse-supplies][data-expeditions]:visible").click()
            p.get_by_role("button", name="Connect", exact=True).click()
            return ctx, p

        context, page = launch_supply_page()

        def install():
            page.get_by_role("button", name="Download and install").click()
            page.locator(".supplyInstallConfirm button[value=accept]").click()

        install()
        if truncate:
            page.get_by_text(re.compile("Download .*incomplete\\.", re.I)).wait_for()
            require(not page.evaluate("id=>catalog.some(book=>book.systemId===id)", manifest["id"]),
                    "Truncated archive entered catalogue")
            # The PWA service worker may cache a failed same-origin test route.
            # Retry from a clean browser context while preserving the exact
            # product assertion that the partial package was not installed.
            context.close()
            context, page = launch_supply_page()
            install()
        status = page.locator('.catalogPanel > p[role="status"]:not(:empty)')
        if manifest["kind"] == "community":
            confirm = page.get_by_role("dialog", name="Install community expeditions?")
            confirm.or_(status).first.wait_for(timeout=90000)
            if confirm.is_visible():
                confirm.get_by_role("button", name="Install", exact=True).click()
        status.wait_for(timeout=90000)
        require(status.inner_text() == item["title"] + " installed.", f"Install result: {status.inner_text()}")
        page.locator(".catalogPanel header button").click()
        page.reload()
        require(page.evaluate("[state.prefs.volume,state.prefs.fxVolume,state.prefs.narrationVolume]") == [0, 21, 62],
                "Audio preferences did not survive reload")
        require(page.evaluate("id=>AtlasLocalPackages.ensureReady(id)", manifest["id"]),
                "Expedition did not restore after reload")
        games = exercise_editions_and_games(page, manifest, expected_games)
        require(not errors, "Browser page errors: " + " | ".join(errors))
        print(f"Browser PASS {manifest['id']}: install, reload, {len(VIEWPORTS)} sizes, {len(games)} game exits", flush=True)
    finally:
        if context:
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, required=True, help="Assembled Pages upload directory")
    parser.add_argument("--station", type=Path, required=True, help="Pinned Supply Station checkout or staged output")
    parser.add_argument("--chromium", type=Path, help="Optional installed Chromium executable")
    parser.add_argument("--only", action="append", default=[], help="Limit browser tests to this catalogue ID. Repeatable.")
    args = parser.parse_args()
    bundled = verify_site(args.site)
    catalogue_path = args.station / "catalog.json"
    catalogue = read_json(catalogue_path)
    require(catalogue["schemaVersion"] == 1, "Unexpected Supply Station catalogue schema")
    print(f"Supply Station catalogue SHA-256 {digest(catalogue_path.read_bytes())}", flush=True)
    items = [item for item in catalogue["items"] if item["type"] == "expedition"]
    require(items and len(items) == len({item["id"] for item in items}), "Missing or duplicate expedition listings")
    require(set(args.only) <= ({item["id"] for item in items} | {manifest["id"].lower() for manifest, _ in bundled}), "Unknown --only expedition ID")
    cases = [(item, *verify_archive(args.station, item)) for item in items]
    if args.only:
        print(f"Targeted browser run: {', '.join(args.only)}", flush=True)
        cases = [case for case in cases if case[0]["id"] in args.only]
        bundled = [case for case in bundled if case[0]["id"].lower() in args.only]

    handler = partial(QuietHandler, directory=args.site.resolve())
    failures = []
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = f"http://127.0.0.1:{server.server_port}/Atlas.html"
        try:
            options = {"executable_path": str(args.chromium)} if args.chromium else {}
            with playwright.chromium.launch(**options) as browser:
                for manifest, expected_games in bundled:
                    try:
                        exercise_bundled(browser, url, manifest, expected_games)
                    except Exception as error:
                        failures.append(manifest["id"])
                        print(f"Browser FAIL bundled {manifest['id']}: {error}", flush=True)
                for index, (item, archive, manifest, expected_games) in enumerate(cases):
                    try:
                        exercise_item(browser, url, item, archive, manifest, expected_games, truncate=index == 0)
                    except Exception as error:
                        failures.append(item["id"])
                        print(f"Browser FAIL {item['id']}: {error}", flush=True)
        finally:
            server.shutdown()
    require(not failures, "Failed browser journeys: " + ", ".join(failures))


if __name__ == "__main__":
    main()
