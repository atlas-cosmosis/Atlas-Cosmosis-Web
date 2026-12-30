#!/usr/bin/env python3
"""Check an Atlas expedition ZIP without executing any package code."""
import argparse
import hashlib
import json
import posixpath
import re
import sys
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import BadZipFile, ZipFile

MAX_BYTES = 256 * 1024**2
HASH = re.compile(r"[0-9a-f]{64}")
EMBEDDED = re.compile(
    rb"""<script\b[^>]*\bid=["']atlas-manifest-v2["'][^>]*>(.*?)</script\s*>""",
    re.I | re.S,
)
INDEX = re.compile(rb"\.push\(\s*(\{.*\})\s*\)\s*;?\s*$", re.S)
GAME = re.compile(rb"<script>\s*const\s+GAME\s*=\s*(.*?)\s*;?\s*</script>", re.I | re.S)
ENGINES = {"newsroom", "network", "resources", "movement", "classification", "sequence"}
PREVIEW_SUFFIXES = {".png", ".webp", ".jpeg", ".jpg", ".svg"}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def safe_path(path):
    return isinstance(path, str) and bool(path) and not re.search(r"[\\:\x00-\x1f]", path) and all(
        part not in {"", ".", ".."} for part in path.split("/")
    )


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key!r}")
        result[key] = value
    return result


@dataclass
class Report:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    manifest: dict = field(default_factory=dict)
    games: set[str] = field(default_factory=set)

    def require(self, condition, location, message):
        if not condition:
            self.errors.append(f"{location}: {message}")
        return condition

    def warn(self, location, message):
        self.warnings.append(f"{location}: {message}")

    def document(self, raw, location):
        try:
            data = json.loads(raw, object_pairs_hook=unique_object)
        except (ValueError, UnicodeError) as error:
            self.require(False, location, f"invalid JSON ({error})")
            return None
        return data if self.require(isinstance(data, dict), location, "expected a JSON object") else None


class AssetTags(HTMLParser):
    """Read literal media and stylesheet references, excluding prose links."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.references = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {"img", "script", "source", "audio", "video", "track"}:
            self.references.append(attrs.get("src"))
        if tag == "video":
            self.references.append(attrs.get("poster"))
        if tag == "link" and "stylesheet" in (attrs.get("rel") or "").lower().split():
            self.references.append(attrs.get("href"))


def inspect_payload(manifest, entries, read, report, site=None):
    """Check packaged or bundled file names, payload pins and edition data."""
    report.manifest = manifest
    require = report.require
    ident, directory = manifest.get("id"), manifest.get("directory")
    if not require(isinstance(ident, str) and re.fullmatch(r"[A-Z][A-Z0-9_-]{1,31}", ident),
                   "Package.json id", "expected a valid uppercase expedition ID"):
        return
    if not require(safe_path(directory) and "/" not in directory,
                   "Package.json directory", "expected one package directory name"):
        return
    schema, kind, version = (manifest.get(k) for k in ("schemaVersion", "kind", "version"))
    require(type(schema) is int and schema in {1, 2}, "Package.json schemaVersion", "expected schema 1 or 2")
    require(kind in ("official", "official-legacy", "community"), "Package.json kind", "unsupported package kind")
    if schema == 2:
        require(manifest.get("format") == "atlas-expedition-2", "Package.json format", "expected atlas-expedition-2")
        require(directory == ident, "Package.json directory", "schema 2 directory must match id")
        require(isinstance(version, str) and re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version),
                "Package.json version", "expected major.minor.patch")
        if kind == "community":
            require(re.fullmatch(r"[A-Z][A-Z0-9]{1,31}", ident),
                    "Package.json id", "community ID must contain only letters and digits")
    elif schema == 1:
        pattern = r"3\.9\.[459](?:[-+.][A-Za-z0-9.-]+)?"
        if kind != "community":
            pattern += r"|[0-9]+\.[0-9]+\.[0-9]+"
        require(isinstance(version, str) and re.fullmatch(pattern, version),
                "Package.json version", "unsupported schema 1 version")
    pins = manifest.get("files")
    if not require(isinstance(pins, dict) and bool(pins), "Package.json files",
                   "expected an object keyed by exact path, not an array"):
        return
    for name in sorted(set(entries) - pins.keys()):
        require(False, name, "archive file missing from Package.json files")
    for name, pin in pins.items():
        where = f"Package.json files[{name!r}]"
        if not require(safe_path(name), where, "invalid relative path"):
            continue
        if not require(name in entries, where, "no archive member with this exact case"):
            continue
        if not require(isinstance(pin, dict), where, "expected size and sha256"):
            continue
        data = read(name)
        require(type(pin.get("size")) is int and len(data) == pin["size"], f"{where}.size",
                f"expected {len(data)} bytes")
        require(isinstance(pin.get("sha256"), str) and HASH.fullmatch(pin["sha256"]) and digest(data) == pin["sha256"],
                f"{where}.sha256", "does not match the archived bytes")
    editions = manifest.get("editions")
    if not require(isinstance(editions, list) and 1 <= len(editions) <= 2,
                   "Package.json editions", "expected one or two editions"):
        return
    edition_ids, edition_modes, game_entries = set(), set(), set()
    for position, edition in enumerate(editions):
        where = f"Package.json editions[{position}]"
        if not require(isinstance(edition, dict), where, "expected an edition object"):
            continue
        eid, entry, index, total = (edition.get(k) for k in ("id", "entry", "index", "lessons"))
        if not require(isinstance(eid, str) and eid.startswith(ident + ":") and eid not in edition_ids
                       and re.fullmatch(r"[A-Za-z0-9:_-]{3,100}", eid),
                       f"{where}.id", "wrong or duplicate edition ID"):
            continue
        edition_ids.add(eid)
        if schema == 2 and kind == "community":
            mode = eid.split(":")[1]
            expected_entry = {"base": "Expedition.html", "hardmode": "Hardmode.html"}.get(mode)
            require(expected_entry is not None and eid.startswith(f"{ident}:{mode}:") and mode not in edition_modes
                    and entry == expected_entry and index == f"Knowledge-{mode}.js",
                    where, "invalid or duplicate community edition files")
            edition_modes.add(mode)
        ok = require(safe_path(entry) and entry in entries and entry.endswith(".html"), f"{where}.entry",
                     "missing HTML entry with exact case")
        ok &= require(safe_path(index) and index in entries and index.endswith(".js"), f"{where}.index",
                      "missing JavaScript index with exact case")
        if not ok:
            continue
        embedded = EMBEDDED.findall(read(entry))
        if not require(len(embedded) == 1, entry, "expected exactly one atlas-manifest-v2 script"):
            continue
        course = report.document(embedded[0], f"{entry} atlas-manifest-v2")
        if course is None:
            continue
        require(course.get("id") == eid and course.get("systemId") == ident, entry, "edition or expedition ID mismatch")
        pages = course.get("pages")
        if not require(type(total) is int and 1 <= total < 20000 and isinstance(pages, list) and len(pages) == total,
                       f"{entry} pages", f"expected {total!r} lessons from Package.json"):
            continue
        if course.get("version") != version:
            report.warn(f"{entry} version", f"embedded version {course.get('version')!r} differs from package {version!r}")
        match = INDEX.search(read(index))
        if match is None:
            report.warn(index, "could not compare the legacy index with the HTML edition")
        else:
            metadata = report.document(match[1], index)
            if metadata is not None:
                require(metadata.get("id") == eid, f"{index} id", "edition ID differs from Package.json")
                for key in ("version", "pages", "customGames", "sources"):
                    if course.get(key) != metadata.get(key):
                        report.warn(f"{index} {key}", f"differs from embedded data in {entry}")
        lesson_ids = set()
        for number, lesson in enumerate(pages):
            where = f"{entry} pages[{number}]"
            if not require(isinstance(lesson, dict), where, "expected a lesson object"):
                continue
            lid = lesson.get("id")
            if require(isinstance(lid, str) and bool(lid.strip()) and lid not in lesson_ids,
                       f"{where}.id", "empty or duplicate lesson ID"):
                lesson_ids.add(lid)
            require(isinstance(lesson.get("title"), str) and bool(lesson["title"].strip()),
                    f"{where}.title", "missing lesson title")
            visual = lesson.get("visual")
            if isinstance(visual, dict) and visual.get("src"):
                asset_reference(visual["src"], entry, f"{where}.visual.src", entries, report, site, directory)
            check_answer(lesson, where, report)
            if isinstance(lesson.get("diagnostic"), dict):
                check_answer(lesson["diagnostic"], f"{where}.diagnostic", report)
        games = course.get("customGames", [])
        if not require(isinstance(games, list), f"{entry} customGames", "expected a list"):
            continue
        seen_games = set()
        for number, game in enumerate(games):
            where = f"{entry} customGames[{number}]"
            if not require(isinstance(game, dict), where, "expected a game object"):
                continue
            gid, game_entry, preview = (game.get(k) for k in ("id", "entry", "preview"))
            if require(isinstance(gid, str) and bool(gid) and gid not in seen_games, f"{where}.id", "empty or duplicate game ID"):
                seen_games.add(gid)
                report.games.add(f"{ident}:{gid}")
            if require(safe_path(game_entry) and game_entry in entries and game_entry.endswith(".html"),
                       f"{where}.entry", "missing game HTML with exact case"):
                game_entries.add(game_entry)
            if not preview:
                report.warn(f"{where}.preview", "missing cabinet preview")
            elif isinstance(preview, str) and preview.startswith("data:image/"):
                continue
            else:
                asset_reference(preview, entry, f"{where}.preview", entries, report, site, directory)
                require(isinstance(preview, str) and Path(preview).suffix.lower() in PREVIEW_SUFFIXES,
                        f"{where}.preview", "expected a local image")
    for name in sorted(n for n in entries if n.endswith(".html")):
        tags = AssetTags()
        tags.feed(read(name).decode("utf-8", errors="replace"))
        for reference in sorted({r for r in tags.references if r}):
            asset_reference(reference, name, f"{name} resource {reference!r}", entries, report, site, directory)
    if kind == "community":
        for name in sorted(game_entries):
            match = GAME.search(read(name))
            if not match:
                require(False, f"{name} GAME", "expected a strict JSON const GAME block for a supported community engine")
                continue
            game = report.document(match[1], f"{name} GAME")
            if game is not None:
                engine = game.get("engineId")
                require(isinstance(engine, str) and engine in ENGINES,
                        f"{name} GAME.engineId", "unsupported community game engine")
                require(isinstance(game.get("config"), dict) and bool(game["config"]), f"{name} GAME.config",
                        "expected a nonempty configuration object")


def check_answer(record, location, report):
    if "answer" not in record and "options" not in record:
        return
    options, answer = record.get("options"), record.get("answer")
    report.require(isinstance(options, list) and type(answer) is int and 0 <= answer < len(options),
                   f"{location}.answer", "must index an existing option")


def asset_reference(value, source, location, entries, report, site, directory):
    if not report.require(isinstance(value, str), location, "expected an asset path"):
        return
    if value.startswith(("data:", "#")):
        return
    try:
        uri = urlsplit(value)
    except ValueError:
        report.require(False, location, "invalid asset URL")
        return
    if uri.scheme or uri.netloc:
        report.warn(location, "external asset cannot be verified for offline use")
        return
    host_root = f"Expeditions/{directory}/"
    path = unquote(uri.path)
    if not path:
        return
    if path.startswith("/"):
        path = path.lstrip("/")
    elif not path.startswith("Expeditions/"):
        path = posixpath.normpath(posixpath.join(host_root, posixpath.dirname(source), path))
    local = path.removeprefix(host_root)
    if not report.require(safe_path(path), location, "invalid resolved asset path"):
        return
    if path.startswith(host_root):
        report.require(local in entries, location, f"{local!r} is not in the package with exact case")
    elif path.startswith(("Assets/", "Core/")):
        if site is not None:
            # Compare actual directory entries even on case-insensitive filesystems.
            parent = site
            for part in path.split("/"):
                if not parent.is_dir() or part not in {p.name for p in parent.iterdir()}:
                    report.require(False, location, f"host asset {path!r} missing or wrong case")
                    return
                parent /= part
            report.require(parent.is_file(), location, f"host asset {path!r} is not a file")
    else:
        report.require(False, location, f"asset path {path!r} escapes the expedition")


def inspect_archive(package, site=None):
    report = Report()
    entries = package.infolist()
    for entry in entries:
        report.require(safe_path(entry.filename.rstrip("/")), entry.filename, "invalid ZIP path")
    paths = [entry.filename for entry in entries if not entry.is_dir()]
    report.require(len({name.casefold() for name in paths}) == len(paths), "ZIP", "duplicate or case-colliding files")
    report.require(sum(entry.file_size for entry in entries) <= MAX_BYTES, "ZIP", "uncompressed payload exceeds 256 MiB")
    manifests = [p for p in paths if p.split("/")[-1] == "Package.json"]
    report.require(len(manifests) == 1, "ZIP", "expected one Package.json")
    if report.errors:
        return report
    manifest_path = manifests[0]
    root = manifest_path.removesuffix("Package.json")
    if not report.require(root.count("/") == 1 and all(p.startswith(root) for p in paths),
                          "ZIP", "expected a single top-level package directory"):
        return report
    if not report.require(package.getinfo(manifest_path).file_size <= 1024**2,
                          "Package.json", "manifest exceeds 1 MiB"):
        return report
    manifest = report.document(package.read(manifest_path), "Package.json")
    if manifest is not None:
        report.require(root.rstrip("/") == manifest.get("directory"), "Package.json directory", "differs from ZIP root")
        inspect_payload(manifest, {p[len(root):] for p in paths if p != manifest_path},
                        lambda p: package.read(root + p), report, site)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zip", nargs="+", type=Path)
    parser.add_argument("--site", type=Path, help="Assembled host directory for checking shared asset references")
    parser.add_argument("--strict", action="store_true", help="Treat legacy, online asset and parity warnings as failures")
    args = parser.parse_args()
    if args.site is not None and not args.site.is_dir():
        parser.error("--site must be an existing directory")
    failed = False
    for path in args.zip:
        try:
            with ZipFile(path) as archive:
                report = inspect_archive(archive, args.site)
        except (OSError, RuntimeError, BadZipFile, ValueError) as error:
            print(f"FAIL {path}: {error}")
            failed = True
            continue
        bad = bool(report.errors or args.strict and report.warnings)
        failed |= bad
        print(f"{'FAIL' if bad else 'PASS'} {path}: {len(report.errors)} errors, {len(report.warnings)} warnings")
        for level, messages in (("ERROR", report.errors), ("WARN", report.warnings)):
            for message in messages:
                print(f"  {level} {message}")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
