# Run the Atlas Cosmosis release gate

The gate uses the **assembled Pages directory** and the **matching Supply Station checkout**. For GitHub Actions, set the host repository variable `SUPPLY_STATION_COMMIT` to the complete 40 character commit SHA from Supply Station. The workflow checks out that revision and runs the gate on `_site` before uploading that same directory to Pages. Supply Station must contain its generated `catalog.json` and the original archives at the exact paths in the catalogue. Use a staged checkout with those files when developing locally.

From the host repository root:

```bash
python3 -m pip install -r tools/requirements-release.txt
python3 -m playwright install chromium
python3 tools/release_gate.py --site /path/to/assembled-host --station /path/to/Supply-Station
```

Use `--chromium /path/to/chromium` for an existing browser executable. Use `--only astr101` for a focused browser rerun. The focused run still verifies every expedition archive in the supplied catalogue. An unrestricted browser run is required for the Pages workflow.

The gate records the host release, shell build, shell inventory SHA-256, catalogue SHA-256, and each expedition ZIP hash. It verifies all shell pins, bundled expedition inventories, published expedition inventory and catalogue agreement, edition IDs and lesson counts, and declared game and preview files. A fresh Chromium profile for each listed expedition exercises setup, the Radio and Settings sequence, Supply Station install, reload, edition entry across five viewport sizes, and launch and exit for every declared exclusive game. The bundled Flight School run checks both editions and its exclusive games. The first browser case also checks that a truncated transfer leaves the catalogue unchanged and a subsequent download succeeds. The runner serves the actual candidate files on localhost and routes Supply Station requests to the pinned catalogue records and archives. Errors and failed journeys produce a failing command.

Record the physical-device acceptance run separately. Open the installed Android Brave PWA and Surface Go Chromium PWA in both orientations. Record the host build, active offline shell build, catalogue revision, and package SHA-256. Check live install, update from the previous release, offline launch after reopen, reset with a disposable profile, touch dragging, mobile keyboard, 140% text, and game completion. Check Firefox and WebKit manually or in their own browser runs. A Chromium automation pass leaves these device and browser checks open.

For a failing package, keep the first failing operation, viewport, package SHA-256 and exact message. For an installed PWA failure, capture the active and available shell builds from Install & update and keep the actual downloaded ZIP before resetting or refreshing the device.
