# Atlas Cosmosis expedition preflight and release gate

## Before submitting an expedition

From the host repository root, run the author check against the **final ZIP** and the **assembled version of Atlas Cosmosis that will install it**.

```bash
python3 tools/expedition_preflight.py --strict --site /path/to/assembled-host /path/to/EXPEDITION.zip
```

The command uses Python’s standard library. Pass several ZIPs to check a batch. It reports the relevant file or lesson and exits with code 1 on errors. Strict mode also fails on warnings, including embedded and index data drift, undeclared cabinet previews and literal online assets. For existing releases, omit `--strict` to see warnings while still failing on errors. Use strict mode for new or edited ZIPs.

The command checks the ZIP root, package version and schema, file inventory and byte pins, edition structure, lesson IDs and lengths, answers, declared lesson visuals, literal HTML media and script references, cabinet paths and recognised community game descriptors. With `--site`, it resolves shared host asset paths and checks exact case. Review the lesson figures and open the cabinets to confirm that figures teach the relevant text and each preview shows the actual game. Browser tests cover runtime asset resolution. Dynamically constructed asset URLs, dependencies inside CSS and factual accuracy need separate review.

## Before publishing

Use the assembled Pages directory and the exact Supply Station checkout pinned for that release. For an upgrade test, also retain the prior Station checkout and its archive files.

```bash
python3 -m pip install -r tools/requirements-release.txt
python3 -m playwright install chromium
python3 tools/release_gate.py \
  --site /path/to/assembled-host \
  --station /path/to/candidate-Supply-Station \
  --previous-station /path/to/previous-Supply-Station
```

Use `--chromium /path/to/chromium` for an existing executable. `--only astr101` limits browser journeys to the selected ID and still preflights the complete supplied expedition catalogue. Leave out `--only` for release runs. The runner logs whether upgrade coverage ran. Without the previous Station checkout, install and offline coverage still run.

| Stage | Evidence |
| --- | --- |
| Static verification | Host and shell build IDs, shell inventory pins, Station catalogue hash, exact archive sizes and hashes, bundled and downloadable expedition preflight |
| Multipart delivery | Chromium requests each declared part in order. The test server serves those original parts and returns 404 for a full ZIP on a multipart listing. A truncated first part and a truncated single-file download must leave the fresh catalogue unchanged. |
| Upgrade | Install the previous archive, recover the first fragment in each unchanged edition, update through Supply Station, reload, and confirm the new catalogue hash and retained fragments. Run this for changed archives that have matching prior IDs. |
| Install and launch | Fresh profiles exercise onboarding, audio sliders, host navigation, Supply Station confirmation, install, and reload. Both editions are opened at five viewport sizes. Each declared exclusive game launches and exits. |
| Offline | Save the app through its offline controls, disable network in Chromium, reload, launch both editions and open a lesson. Decode its figure when the renderer displays one. |

Test the installed Android Brave PWA and Surface Go Chromium PWA separately in both orientations. Cover update across two actual deployments, restart while offline, touch dragging, 140% text, disposable-profile factory reset, and game completion. Keep separate Firefox and WebKit results. Record host build, active shell build, catalogue revision, package hash, viewport and the first failing interaction. This expedition gate covers expedition downloads. The full Station catalogue generator check covers radio packs and themes separately.

## Community media regression check

The gate reproduced the blank INFR237 lesson image with the image file present and decodable in the ZIP. The affected 4.5.7 shell replaced community package image paths with host-owned Blob URLs. The sandboxed expedition frame could not read those URLs. The updated shared runtime keeps community media paths for the existing local media bridge, which serves media from installed bytes. Its cache now verifies the current stored file before reusing a prior response.

The handoff includes `Host_4.5.7_Candidate/Core/SharedPlatform.js`, `Host_4.5.7_Candidate/Core/ExpeditionRenderers.js`, and their matching `shell.json`. Apply the three files to the exact 4.5.7 assembled baseline for the local retest. When promoting a later candidate, regenerate the shell inventory for its complete Pages tree. Apply the host files before building the deployment overlay. The INFR237 test uses its existing Station package.

```bash
python3 tools/release_gate.py --site /path/to/assembled-host \
  --station /path/to/candidate-Supply-Station --only infr237
```
