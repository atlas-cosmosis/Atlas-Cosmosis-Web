#!/usr/bin/env python3
"""Capture standalone game layouts; use release_gate.py for installed game journeys."""
import argparse
import json
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from expedition_preflight import safe_path

VIEWPORTS = [(1440, 900), (1024, 640), (768, 1024), (844, 390), (390, 844)]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, required=True)
    parser.add_argument('--station', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--chromium', type=Path)
    parser.add_argument('--only', help='Optional game filename stem for a focused capture')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    results = []
    with tempfile.TemporaryDirectory() as directory, sync_playwright() as playwright:
        root = Path(directory)
        (root / 'Assets').symlink_to(args.site.resolve() / 'Assets')
        expeditions = root / 'Expeditions'
        expeditions.mkdir()
        (expeditions / 'ATLAS101').symlink_to(args.site.resolve() / 'Expeditions/ATLAS101')
        items = json.loads((args.station / 'supplies.json').read_text())
        for item in items:
            if item['type'] != 'expedition':
                continue
            with ZipFile(args.station / item['file']) as archive:
                for name in archive.namelist():
                    if not name.endswith('/'):
                        if not safe_path(name):
                            raise ValueError(f'Unsafe package member: {name}')
                        target = expeditions / name
                        target.parent.mkdir(parents=True, exist_ok=True)
                        target.write_bytes(archive.read(name))
        handler = partial(QuietHandler, directory=directory)
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        options = {'args': ['--no-sandbox']}
        if args.chromium:
            options['executable_path'] = str(args.chromium)
        browser = playwright.chromium.launch(**options)
        for game in sorted(expeditions.glob('*/Exclusive/*.html')):
            if args.only and game.stem != args.only:
                continue
            code = game.parent.parent.name
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            for index, (width, height) in enumerate(VIEWPORTS + [(1440, 900)]):
                page.set_viewport_size({'width': width, 'height': height})
                theme = 'light' if index == len(VIEWPORTS) else 'dark'
                started = time.perf_counter()
                page.goto(f'http://127.0.0.1:{server.server_port}/Expeditions/{game.relative_to(expeditions).as_posix()}')
                page.evaluate('theme => { document.documentElement.dataset.theme=theme; document.documentElement.dataset.atlasScheme=theme; }', theme)
                page.wait_for_timeout(250)
                layout = page.evaluate('''() => {
                    const canvases = [...document.querySelectorAll('canvas')].map(canvas => {
                        const r=canvas.getBoundingClientRect();
                        return {id:canvas.id,width:r.width,height:r.height,
                            backingWidth:canvas.width,backingHeight:canvas.height,
                            fit:getComputedStyle(canvas).objectFit};
                    });
                    return {canvases,
                        scroll:Math.max(document.body.scrollHeight,document.documentElement.scrollHeight)-innerHeight,
                        horizontalOverflow:document.documentElement.scrollWidth-innerWidth,
                        guard:!!document.querySelector('#atlasRotateGuard[data-active="true"]')};
                }''')
                page.screenshot(path=str(args.output / f'{code}-{game.stem}-{width}x{height}-{theme}.png'))
                results.append(dict(code=code, game=game.stem, width=width, height=height,
                                    theme=theme, loadMs=(time.perf_counter()-started)*1000,
                                    errors=list(errors), **layout))
            page.close()
        browser.close()
        server.shutdown()
    (args.output / 'results.json').write_text(json.dumps(results, indent=2)+'\n')
    print(f'Captured {len(results)} layouts. Installed-host checks remain required.')


if __name__ == '__main__':
    main()
