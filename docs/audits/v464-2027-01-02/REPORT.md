# Atlas Cosmosis 4.6.4 audit fixes and CSS consolidation, pass 1

Candidate only. Published to review/gemini-464-audit for independent review; no deployment was performed. Findings were checked against the supplied v4.6.4 audit and the locally assembled live baseline. Audio remains OGG-only at the user's direction; all nine AAC fallback files and selection code were removed.

## Findings and disposition

| Audit finding | Work completed |
| --- | --- |
| Frame Forensics controls covered by nested HUD | Fixed shared GameBridge header detection to use the exit control's containing header before searching generic HUDs. Touch-tested all three view modes at 844×390. |
| Version drift | Corrected both initial HTML and JavaScript fallback labels to 4.6.4. Existing Release.json lookup remains authoritative. Release gate now rejects inconsistent fallback/footer versions. |
| ASTR101 legacy home, dark overrides and wording | Both editions use the existing shared ExpeditionHub. Removed the forced dark theme override, bound surfaces and eyebrow text to theme tokens, and changed the reported user-facing Hardmode lesson wording to Deep Dive. |
| Lateral Lab tabs | Four tabs wrap into two columns on narrow screens. All four tabs were individually touch-tested at 390×844. |
| Eight distorted game canvases | Shared CanvasKit fits the seven interactive drawing surfaces to their backing ratios; Dino Roam previews contain the original artwork. Fixed canvas sizing declarations that conflicted with the fitter. |
| Seven games with low-contrast controls | Corrected the reported red, orange, blue and green controls. Targeted computed contrast checks pass AA, with measured ratios above 5.9:1. |
| AAC recommendation | Not adopted in the final candidate: OGG-only as requested. All nine existing OGG files decode; running music volume changes from 0.15 to 0.50. |
| ZIP overlay deployment chain | Application source is under app/. Removed the six root deployment ZIPs and follow-up overlay directory; workflow copies app/ directly. Exact candidate Station commit remains pinned. Removed approximately 34.5 MB of root ZIPs from the branch's current tree, without rewriting Git history. |
| Embedded artwork and large bundles | Extracted byte-identical Cosmos WebPs into cacheable assets. Artwork JS fell from 284,525 to 1,080 bytes, with 128,144 bytes in image files. Verified CommunityRuntime and ExpeditionRenderers already remain unloaded at startup. |
| CSS duplication | First pass moves repeated Media Literacy and Infrastructure rules into the existing ExclusiveGameShell.css. Approximately 15.3 KB of duplicate inline rules removed and 8.5 KB of shared declarations added: approximately 6.9 KB net deduplication before the additional compact-layout fixes. No new polish stylesheet or CSS framework. |
| Starter viewport height | Replaced the starter's 100vh with 100dvh. |
| Typography | Preserved dash-matching regex behaviour using Unicode escapes. |
| Reduced motion | OS reduced-motion preference now skips the blocking warp even when an older saved setting requests full motion. |

Additional regressions found during verification: the Supply Station update confirmation could fail normal automated clicks because of hover movement; confirmation controls now stay stationary. Short landscape screens scrolled in Moon Lab, Orbit Builder, Space Run and Town Planner; their layouts now use the available height without the reported overflow.

## Regression coverage

- 46 exclusive games, 276 standalone layout captures: 1440×900 dark/light, 1024×640, 768×1024, 844×390 and 390×844. Zero covered button centres and zero horizontally clipped buttons in the final matrix.
- 46 games opened inside the real host, each at 390×844, 844×390, 768×1024, 1024×600 and 1366×768: 230 installed game layouts. No horizontal overflow; no page scrolling on the tested tablet landscape sizes. Every game exited back to Arcade.
- All ten external official expeditions installed, reloaded and reopened offline, plus bundled Flight School. Seven exact old-to-new package updates verified, including both editions' retained progress.
- Interrupted downloads, modified archives, folder scan merge/cancel/invalid selection, offline save conflict and quota recovery checks passed.
- All four MEDI101 games exercised offline; all 12 Verification Desk evidence plates decoded and enlarged.
- Eight host routes at six sizes and two schemes: 96 route checks. No horizontal overflow or runtime errors in these journeys.
- 167 JavaScript scripts parsed without syntax errors.
- Flat source assembly and every offline inventory file hash verified. After the browser gate, two imported files received whitespace-only normalisation; syntax and inventory checks were rerun. The app/ source matches the tested site byte for byte.
- All nine OGG recordings fully decoded through Web Audio. Live playback volume test passed. No AAC files remain in the candidate or offline inventory.

Standalone pages for Neural Override, Skeleton Assembly, Fragment Rush and Constellation Builder require host-provided briefing helpers. Their standalone error records are retained as harness limitations, and their actual installed-host journeys passed. Standalone Dr. Cosmos measurements still show a small backing/display ratio difference around 3–4%; this was present in the baseline and was not one of the eight reported canvas fixes. This pass does not claim every pre-existing implementation issue has been eliminated.

## Performance

| Metric, median of five | Live baseline | Candidate |
| --- | ---: | ---: |
| Cold load at 4× CPU | 562.8 ms | 450.7 ms |
| Script time at startup | 125.7 ms | 92.2 ms |
| Layout time at startup | 50.0 ms | 49.1 ms |
| JavaScript heap | 3.7 MiB | 3.5 MiB |

Observed cold load median improved by 19.9%. These figures are observational, with normal run-to-run variation. A three-pair Pollinator Rush repeat retained the same frame interval despite variation in scripting totals. The seven game scene samples retained 95th-percentile frame intervals of approximately 16.7–16.8 ms; individual scripting totals varied and are retained in the raw report. No improvement on physical hardware is claimed. Raw evidence is recorded alongside this report. Cold startup uses five fresh browser contexts per build at 4× CPU throttling. Game profiling samples 89 animation-frame intervals for each of seven affected game scenes per build at the same throttle. These are local headless Chromium measurements, not physical Surface Go frame-rate certification.

## Remaining consolidation work

The first CSS pass deliberately stops short of a global cascade rewrite. HostCore/HostLayout specificity debt and remaining game-specific inline styles still need later passes. No duplicate top-level host rule blocks were found that could safely be deleted automatically. A blanket introduction of @layer would change precedence against existing unlayered rules and is not included.

ANAT101 scientific shard splitting, and converting duplicated edition HTML to one data-driven shell, remain larger architectural tasks. They were not silently presented as completed. Safari/Firefox and physical-device UAT were not performed in this environment; OGG compatibility on those targets needs checking against the supported browser versions.

## Reproduction

Run from the host repository, with the matching Station checkout and the prior Station baseline:

```sh
python3 tools/release_gate.py --site app --station STATION --previous-station PREVIOUS_STATION --critical --expect-update dino101 --expect-update astr101 --expect-update medi101 --expect-update ecol101 --expect-update envr111 --expect-update infr237 --expect-update plan121
python3 tools/layout_snapshot.py --site app --station STATION --output /tmp/atlas-layouts
python3 tools/performance_regression.py --baseline BASELINE_SITE --site app --output /tmp/atlas-performance
```

An optional --chromium path selects an existing Chromium executable. Set ATLAS_REGRESSION_EVIDENCE to a directory to retain installed game screenshots. The Station candidate must be published before the host workflow can resolve its pinned commit; both review branches are published, while main and the live sites remain unchanged.

Candidate Station commit: `3650d1d37bda6c6bb0ff0b899a0543d0dd93aaa9`. Exact live upgrade baseline: `8693ad1433b44f97275a399aa8b0f654ed858c16`. Both are local commits; the candidate includes the baseline in its ancestry.

Published Station review commit: `bb3d05ad1e5c80e68ff38cb7bf492bda954d798a`; published live baseline: `622269aff579c60f3b5aebef90d00fd6590daa5c`. These have the same file trees as the locally tested candidate and baseline. The host workflow uses these published pins.
