#!/usr/bin/env python3
"""Verify the assembled Pages artifact and exercise its expedition install journeys."""
import argparse
import io
import json
import os
import re
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

from expedition_preflight import Report, digest, inspect_archive, inspect_payload, safe_path


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def verified(report, label, historical=False):
    require(not report.errors, label + ":\n" + "\n".join(report.errors))
    if not historical:
        require(report.manifest.get("schemaVersion") == 2, f"{label}: expected schema 2")
        require(not report.warnings, label + ":\n" + "\n".join(report.warnings))
    if report.warnings:
        print(f"{label}: {len(report.warnings)} preflight warnings (run expedition_preflight.py for details)", flush=True)
    return report


def verify_site(site):
    release = read_json(site / "Release.json")
    expected_version = "v" + release["build"]
    setup_source = (site / "Core/HostSetupAndNavigator.js").read_text()
    require("const ATLAS_BUILD_VERSION='" + expected_version + "';" in setup_source,
            "Host fallback version differs from Release.json")
    entry_source = (site / "Atlas.html").read_text()
    require(re.search(r'id="buildVersionMark"[^>]*>' + re.escape(expected_version) + r'</', entry_source),
            "Initial footer version differs from Release.json")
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
        report = Report()
        inspect_payload(manifest, files, lambda name: (folder / name).read_bytes(), report, site)
        bundled.append((manifest, verified(report, folder.name).games))
    print(f"Host {release['build']} | shell {shell['build']} | inventory SHA-256 {digest(shell_bytes)}", flush=True)
    return bundled


def verify_archive(station, item, site=None, historical=False):
    name = item["file"]
    require(safe_path(name) and PurePosixPath(name).parent.as_posix() == "packages/expeditions",
            f"Invalid catalogue package path: {name}")
    if item.get("parts"):
        chunks = []
        seen = set()
        for index, part in enumerate(item["parts"], start=1):
            part_path = part["file"]
            require(safe_path(part_path) and PurePosixPath(part_path).parent.as_posix() == "packages/expeditions/parts"
                    and part_path.casefold() not in seen, f"{item['id']}: invalid or duplicate part {part_path}")
            seen.add(part_path.casefold())
            chunk = (station / part_path).read_bytes()
            require(len(chunk) == part["bytes"] and digest(chunk) == part["sha256"],
                    f"{item['id']}: download part {index} size or SHA-256 mismatch")
            chunks.append(chunk)
        data = b"".join(chunks)
        if not historical:
            require((station / name).read_bytes() == data, f"{name}: direct ZIP differs from multipart")
        archive = io.BytesIO(data)
        source = "verified multipart download"
    else:
        archive = station / name
        data = archive.read_bytes()
        source = "catalogue ZIP"
    require(len(data) == item["bytes"] and digest(data) == item["sha256"],
            f"{item['id']}: {source} size or SHA-256 mismatch")
    with ZipFile(archive) as package:
        report = verified(inspect_archive(package, site), name, historical=historical)
    manifest = report.manifest
    require(manifest["id"].lower() == item["id"] and manifest["version"] == item["version"],
            f"{name}: package ID or version differs from catalogue")
    if not historical:
        require(item.get("official") is True and manifest["kind"] == "official", f"{name}: expected official catalogue and manifest flags")
    print(f"Verified {manifest['id']} {manifest['version']} via {source} | {len(data)} bytes | {digest(data)}", flush=True)
    return station / name, manifest, report.games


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
            # The shared home intentionally omits the expedition intro heading.
            expect(frame.locator("main > .atlasSharedHome")).to_be_visible()
            expect(frame.locator(".atlasSharedHome button[data-go=system]")).to_be_visible()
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
            stage = "responsive game layouts"
            for width, height in VIEWPORTS:
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_timeout(220)
                no_horizontal_overflow(frame, game)
                layout = frame.locator("html").evaluate("""el => ({
                    scroll: Math.max(el.scrollHeight,document.body.scrollHeight)-innerHeight,
                    guard: !!document.querySelector('#atlasRotateGuard[data-active="true"]')
                })""")
                if width > height and height >= 500 and not layout["guard"]:
                    require(layout["scroll"] <= 2, f"{game}: tablet landscape scrolls {layout['scroll']}px at {width}x{height}")
                if game.rsplit(":", 1)[-1] in ("frame-forensics", "lateral-lab"):
                    unreachable = frame.locator("html").evaluate("""() => {
                        const selectors='header.topbar button,#choicesGrid button,.tab-bar button,.verdicts button';
                        return [...document.querySelectorAll(selectors)].filter(el => {
                            const r=el.getBoundingClientRect(), s=getComputedStyle(el);
                            return !el.disabled && r.width>0 && r.height>0 && s.visibility!=='hidden' &&
                                (r.left< -1 || r.top< -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1);
                        }).map(el => el.id || el.textContent.trim());
                    }""")
                    require(not unreachable, f"{game}: essential controls outside viewport at {width}x{height}: {unreachable}")
                evidence = os.environ.get("ATLAS_REGRESSION_EVIDENCE")
                if evidence:
                    target = Path(evidence) / manifest["id"]
                    target.mkdir(parents=True, exist_ok=True)
                    page.locator("#customFrame").screenshot(path=str(target / f"{game.replace(chr(58), chr(45))}-{width}x{height}.png"))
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


def open_supply(page):
    award = page.locator("dialog.awardBadge[open] .awardContinue6")
    if award.is_visible():
        award.evaluate("el => el.click()")
    page.evaluate("navigate('hub')")
    page.locator('.navigatorUi [data-visit="supply"]:visible').click()


def save_offline_and_reopen(page, manifest):
    open_supply(page)
    page.locator('[data-offline]:visible').first.click()
    offline = page.get_by_role("dialog").filter(has=page.get_by_role("heading", name="Offline app"))
    offline.get_by_role("button", name="Check download size").click()
    offline.get_by_role("button", name="Save offline").click()
    expect(offline.get_by_role("status")).to_contain_text("Ready offline.", timeout=90000)
    offline.get_by_role("button", name="Close").click()
    page.wait_for_function("()=>Boolean(navigator.serviceWorker.controller)")
    page.context.set_offline(True)
    try:
        page.reload()
        require(page.evaluate("async id=>(await AtlasLocalPackages.ensureReady(id)).ok", manifest["id"]),
                f"{manifest['id']}: package did not restore with network disabled")
        for edition in manifest["editions"]:
            page.evaluate("id=>launch(id)", edition["id"])
            frame = page.frame_locator("#expedition")
            expect(frame.locator("main > .atlasSharedHome")).to_be_visible()
            expect(frame.locator(".atlasSharedHome button[data-go=system]")).to_be_visible()
            frame.locator("main button[data-lesson]:visible").first.click()
            lesson = frame.locator("main .lessonlayout").first
            expect(lesson).to_be_visible()
            figure = lesson.locator("img.lessonFigure").first
            if figure.count():
                # Community figures are hydrated by an asynchronous host message.
                handle = figure.element_handle()
                frame_owner = handle.owner_frame()
                require(frame_owner is not None, f"{edition['id']}: lesson frame detached")
                frame_owner.wait_for_function("(img)=>img.complete && img.naturalWidth>0", arg=handle, timeout=8000)
                require(figure.evaluate("async img=>{await img.decode();return img.naturalWidth>0}"),
                        f"{edition['id']}: first lesson figure failed offline")
            page.locator("#returnFlight").evaluate("(el)=>el.click()")
            page.wait_for_function("()=>!active")
    finally:
        page.context.set_offline(False)


def record_update_progress(page, previous, current):
    common_ids = {edition["id"] for edition in previous["editions"]} & {
        edition["id"] for edition in current["editions"]
    }
    require(common_ids == {edition["id"] for edition in current["editions"]} and common_ids,
            f"{current['id']}: missing edition IDs for required update checks")
    progress = {}
    for edition_id in sorted(common_ids):
        page.evaluate("id=>launch(id)", edition_id)
        frame = page.frame_locator("#expedition")
        frame.locator("main button[data-lesson]:visible").first.click()
        lesson = frame.locator("main .lessonlayout").first
        expect(lesson).to_be_visible()
        first = frame.locator("script#atlas-manifest-v2").evaluate(
            "document => JSON.parse(document.textContent).pages[0]"
        )
        frame.locator(f'#mission button[data-answer="{first["answer"]}"]').click()
        page.wait_for_function("([id,lesson])=>snapshots[id]?.ids?.includes(lesson)", arg=[edition_id, first["id"]])
        progress[edition_id] = first["id"]
        page.locator("#returnFlight").evaluate("(el)=>el.click()")
        page.wait_for_function("()=>!active")
    return progress


def exercise_item(browser, url, item, archive, manifest, expected_games, truncate, previous=None):
    errors = []
    cors = {"access-control-allow-origin": "*"}
    chosen, chosen_archive = item, archive
    attempts = []
    cut = False

    def serve(route):
        path = route.request.url.split("?", 1)[0].split("/Supply-Station/", 1)[1]
        parts = chosen.get("parts", [])
        sources = {p["file"]: (chosen_archive.parents[2] / p["file"], p["bytes"]) for p in parts}
        if not parts:
            sources[chosen["file"]] = (chosen_archive, chosen["bytes"])
        attempts.append(path)
        if path not in sources:
            route.fulfill(status=404, body="Not a published download for this listing", headers=cors)
            return
        source, count = sources[path]
        first_file = parts[0]["file"] if parts else chosen["file"]
        if cut and path == first_file:
            with source.open("rb") as stream:
                route.fulfill(body=stream.read(count // 2), headers=cors)
        else:
            route.fulfill(path=source, headers=cors)

    def launch_supply_page():
        ctx = browser.new_context(viewport=dict(width=VIEWPORTS[0][0], height=VIEWPORTS[0][1]))
        try:
            p = ctx.new_page()
            p.set_default_timeout(20000)
            p.on("pageerror", lambda error: errors.append(str(error)))
            award = p.locator("dialog.awardBadge[open] .awardContinue6")
            p.add_locator_handler(award, lambda: award.evaluate("el => el.click()"))
            p.route("**/Supply-Station/catalog.json*", lambda route: route.fulfill(
                json={"schemaVersion": 1, "items": [chosen]}, headers=cors))
            p.route("**/Supply-Station/packages/expeditions/**", serve)
            p.goto(url)
            complete_setup(p)
            host_navigation(p)
            return ctx, p
        except Exception:
            ctx.close()
            raise

    def install(page, kind, update=False, incomplete=False):
        attempts.clear()
        open_supply(page)
        page.locator("[data-browse-supplies][data-expeditions]:visible").click()
        page.get_by_role("button", name="Connect", exact=True).click()
        if update:
            page.locator(".catalogPanel [data-mode=Updates]").click()
        page.get_by_role("button", name="Update ready" if update else "Install", exact=True).click()
        page.locator(".supplyInstallConfirm button[value=accept]").click()
        parts = chosen.get("parts", [])
        expected = [p["file"] for p in parts] if parts else [chosen["file"]]
        status = page.locator('.catalogPanel > p[role="status"]:not(:empty)')
        if incomplete:
            status.wait_for(timeout=90000)
            require(attempts == expected[:1], f"{chosen['id']}: wrong route for interrupted transfer: {attempts}")
            require(re.search(r"Download .*incomplete\.", status.inner_text(), re.I),
                    f"{chosen['id']}: incomplete package result: {status.inner_text()}")
            require(not page.evaluate("id=>catalog.some(book=>book.systemId===id)", manifest["id"]),
                    "Truncated archive entered catalogue")
            return
        if kind == "community":
            confirm = page.get_by_role("dialog", name="Install community expeditions?")
            confirm.or_(status).first.wait_for(timeout=90000)
            if confirm.is_visible():
                confirm.get_by_role("button", name="Install", exact=True).click()
        status.wait_for(timeout=90000)
        require(attempts == expected,
                f"{chosen['id']}: expected only {expected}, requested {attempts}")
        require(status.inner_text() == chosen["title"] + " installed.", f"Install result: {status.inner_text()}")
        page.locator(".catalogPanel header .supplyCloseBtn").click()

    context = None
    progress = {}
    try:
        if truncate:
            cut = True
            context, page = launch_supply_page()
            install(page, manifest["kind"], incomplete=True)
            print(f"Transfer PASS {manifest['id']}: incomplete download rejected", flush=True)
            context.close()
            context = None
            cut = False
        if previous:
            chosen, chosen_archive, previous_manifest = previous
        context, page = launch_supply_page()
        install(page, previous_manifest["kind"] if previous else manifest["kind"])
        if previous:
            page.reload()
            require(page.evaluate("async id=>(await AtlasLocalPackages.ensureReady(id)).ok", manifest["id"]),
                    "Previous edition did not restore before update")
            progress = record_update_progress(page, previous_manifest, manifest)
            chosen, chosen_archive = item, archive
            install(page, manifest["kind"], update=True)
        page.reload()
        require(page.evaluate("[state.prefs.volume,state.prefs.fxVolume,state.prefs.narrationVolume]") == [0, 21, 62],
                "Audio preferences did not survive reload")
        require(page.evaluate("async id=>(await AtlasLocalPackages.ensureReady(id)).ok", manifest["id"]),
                "Expedition did not restore after reload")
        require(page.evaluate("id=>localStorage.getItem('atlasPanel.pack.'+id)", item["id"]) == item["sha256"],
                "Reload did not retain the exact installed catalogue hash")
        for edition_id, lesson_id in progress.items():
            require(page.evaluate("([id,lesson])=>snapshots[id]?.ids?.includes(lesson)", [edition_id, lesson_id]),
                    f"{edition_id}: fragment {lesson_id} did not survive update and reload")
        if previous:
            print(f"Update PASS {manifest['id']}: {previous[0]['version']} to {item['version']}"
                  f", progress retained in {len(progress)} editions", flush=True)
        games = exercise_editions_and_games(page, manifest, expected_games)
        save_offline_and_reopen(page, manifest)
        if manifest["id"] == "MEDI101":
            from critical_uat import verify_medi_evidence
            verify_medi_evidence(page, archive)
        require(not errors, "Browser page errors: " + " | ".join(errors))
        print(f"Browser PASS {manifest['id']}: install, reload, offline reopen, {len(VIEWPORTS)} sizes, {len(games)} game exits",
              flush=True)
    finally:
        if context:
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, required=True, help="Assembled Pages upload directory")
    parser.add_argument("--station", type=Path, required=True, help="Pinned Supply Station checkout or staged output")
    parser.add_argument("--previous-station", type=Path, help="Previous Station checkout for exact update checks")
    parser.add_argument("--chromium", type=Path, help="Optional installed Chromium executable")
    parser.add_argument("--only", action="append", default=[], help="Limit browser tests to this catalogue ID. Repeatable.")
    parser.add_argument("--critical", action="store_true", help="Require the full catalogue, update checks, and critical browser regressions")
    parser.add_argument("--expect-update", action="append", default=[], help="Require an exact update test for this catalogue ID")
    args = parser.parse_args()
    if args.critical:
        require(not args.only, "Critical mode requires the full catalogue")
        require(bool(args.previous_station) == bool(args.expect_update),
                "Historical update checks require a previous Station and explicit expected updates")
    bundled = verify_site(args.site)
    catalogue_path = args.station / "catalog.json"
    catalogue = read_json(catalogue_path)
    require(catalogue["schemaVersion"] == 1, "Unexpected Supply Station catalogue schema")
    print(f"Supply Station catalogue SHA-256 {digest(catalogue_path.read_bytes())}", flush=True)
    items = [item for item in catalogue["items"] if item["type"] == "expedition"]
    require(items and len(items) == len({item["id"] for item in items}), "Missing or duplicate expedition listings")
    require(set(args.only) <= ({item["id"] for item in items} | {manifest["id"].lower() for manifest, _ in bundled}), "Unknown --only expedition ID")
    cases = [(item, *verify_archive(args.station, item, args.site)) for item in items]
    if args.only:
        print(f"Targeted browser run: {', '.join(args.only)}", flush=True)
        cases = [case for case in cases if case[0]["id"] in args.only]
        bundled = [case for case in bundled if case[0]["id"].lower() in args.only]

    previous = {}
    if args.previous_station:
        prior_catalogue = read_json(args.previous_station / "catalog.json")
        require(prior_catalogue.get("schemaVersion") == 1, "Unexpected previous Station catalogue schema")
        old = {item["id"]: item for item in prior_catalogue["items"] if item["type"] == "expedition"}
        for item, _, _, _ in cases:
            prior = old.get(item["id"])
            if prior and prior["sha256"] != item["sha256"]:
                prior_archive, prior_manifest, _ = verify_archive(args.previous_station, prior, args.site, historical=True)
                if prior_manifest["schemaVersion"] == 1:
                    print(f"{prior['id']}: schema 1 requires a fresh package install", flush=True)
                    continue
                if prior_manifest["kind"] == "community" and "official" not in prior:
                    # Preserve this archived listing's original install mode even
                    # when the same ID now has an official approval.
                    prior = {**prior, "official": False}
                previous[item["id"]] = (prior, prior_archive, prior_manifest)
        print("Exact update cases: " + (", ".join(previous) or "none in the selected catalogues"), flush=True)
    else:
        print("Exact update cases not run: supply --previous-station", flush=True)

    missing = set(args.expect_update) - previous.keys()
    require(not missing, f"Required update cases missing: {sorted(missing)}")
    if args.critical:
        expected = {"anat101", "astr101", "dino101", "ecol101", "envr111", "geo101", "hydr311", "infr237", "medi101", "plan121"}
        require(expected <= {item["id"] for item, *_ in cases}, "An official expedition is missing from the critical gate")
    single = next((item["id"] for item, *_ in cases if not item.get("parts")), None)
    handler = partial(QuietHandler, directory=args.site.resolve())
    failures = []
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = f"http://127.0.0.1:{server.server_port}/Atlas.html"
        try:
            options = {"executable_path": str(args.chromium)} if args.chromium else {}
            with playwright.chromium.launch(**options) as browser:
                if args.critical:
                    from critical_uat import verify_critical_flows
                    verify_critical_flows(browser, url, args.site, cases, complete_setup, open_supply)
                for manifest, expected_games in bundled:
                    try:
                        exercise_bundled(browser, url, manifest, expected_games)
                    except Exception as error:
                        failures.append(manifest["id"])
                        print(f"Browser FAIL bundled {manifest['id']}: {error}", flush=True)
                for item, archive, manifest, expected_games in cases:
                    try:
                        exercise_item(browser, url, item, archive, manifest, expected_games,
                                      truncate=bool(item.get("parts")) or item["id"] == single,
                                      previous=previous.get(item["id"]))
                    except Exception as error:
                        failures.append(item["id"])
                        print(f"Browser FAIL {item['id']}: {error}", flush=True)
        finally:
            server.shutdown()
    require(not failures, "Failed browser journeys: " + ", ".join(failures))


if __name__ == "__main__":
    main()
