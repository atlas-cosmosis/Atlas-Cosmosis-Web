# Gemini handover integration and independent retest

This increment integrates the supplied `Atlas_Cosmosis_v464_Polish_1_2_3_GPT_Integration.zip` into the 4.6.4 review candidate. The ZIP SHA-256 matches `c6b98ec0e86b876097e5b26d6e65d9c212302de69c74259cd8cc361501ba53a1`. Main and the live sites are unchanged.

## Integrated changes

| Package | Previous review | New candidate | Changes |
| --- | --- | --- | --- |
| DINO101 | 1.0.10 | 1.0.11 | Supplied dinosaur preview sizing, byte-for-byte. |
| MEDI101 | 1.0.1 | 1.0.2 | Supplied header compression fixes, extended to keep answer controls inside the viewport. |
| GEO101 | 1.0.7 | 1.0.8 | Supplied Atlas Quest viewport-height fallback, byte-for-byte. |

Package inventories, archive hashes, catalogue metadata, host trust pins and offline inventory were regenerated. Audio remains OGG-only.

The unmodified Media Literacy handover removed header spill but pushed verdict controls below the viewport on phones. Frame Forensics also retained off-screen answer choices. The additional correction uses a shared `data-game-layout="inspection"` layout in the existing ExclusiveGameShell.css: header and answers have reserved rows, while reading material scrolls inside bounded panels. Frame Forensics scales its comparison graphics within their cards. New cases reset panel scroll positions; the outer game does not scroll or jump. Labels, colours, question content and scoring were preserved. Duplicate `data-game-family` attributes were removed from the four MEDI101 game roots.

This is not a new design, CSS framework or separate polish stylesheet. It is also not a claim that all CSS consolidation is finished.

## Independent verification

- 276 standalone game layouts across all 46 games: zero covered button centres and zero horizontally clipped buttons in the final matrix.
- 44 focused layouts across the four supplied games at 11 sizes, from 320×568 through tablet portrait/landscape to 2560×1440: zero header spill, off-screen enabled buttons or covered button centres. Dino preview box ratios differ from the backing ratio by less than 0.01%, within subpixel rounding.
- Both Media Literacy games completed all six cases, reached the summary and replayed at five phone/tablet sizes: 60 completed cases. Outer document and main game container stayed at scroll position zero. Evidence/feedback panels can scroll where necessary on small screens.
- All 46 installed games opened at five sizes and exited back to Arcade. All ten external official expeditions plus bundled Flight School passed the full release gate, including offline reopen, integrity checks, interrupted downloads and save recovery.
- Eight package upgrades tested from the live 4.6.4 Station baseline. The three changed packages also passed upgrades from the prior review candidate.
- All 12 Verification Desk evidence plates decoded and enlarged offline; all four MEDI101 games completed offline.
- 163 JavaScript scripts parsed without syntax errors. Catalogue validation and complete offline inventory verification passed.
- All nine OGG recordings decoded. Live music volume changes from 15% to 50% still affect the running track.
- The CI release gate now checks the essential Media Literacy header, tab and answer controls against viewport bounds, addressing a gap in the earlier checks.

Raw results and three actual screenshots are in the accompanying retest/ directory. Standalone host-helper limitations and the unchanged small Dr. Cosmos ratio observation from REPORT.md still apply. These results do not certify Safari, Firefox or physical devices, nor every possible gameplay outcome in every other game.

## Corrections to the supplied backlog

The following handover entries are already implemented and were independently verified:

- `CommunityRuntime` and `ExpeditionRenderers` remain idle and unloaded at startup (`loadCount: 0`).
- CosmosArtwork.js is 1,080 bytes, with the original image bytes in cached local WebPs; it is no longer the cited 277.9 KB base64 bundle.
- OS reduced-motion preference skips the Arcade warp even with full saved motion enabled. A normal-motion control run creates the warp; the reduced-motion run changes views immediately without it.

## Work that remains

Full CSS consolidation is unfinished. The eleven host stylesheets still contain 373 `!important` declarations. Remaining inline game CSS, host cascade ownership and later consolidation passes require separate work. ANAT101 scientific shard splitting and data-driven edition-shell deduplication are also outstanding. This integration does not perform a blanket @layer migration or those architectural changes.

## Performance retest

The comparison is against the previous review candidate, using five fresh contexts per build at 4× CPU throttling. Median cold load was 508.8 ms before and 508.1 ms after: effectively unchanged. Startup script time was 116.7 → 121.8 ms and heap 3.4496 → 3.4506 MiB. Four targeted scene samples retained 95th-percentile frame intervals of approximately 16.7–16.8 ms, with no runtime errors. These short local measurements are not physical-device certification.

The matching Supply Station review commit is `113f0bde1b8bd81006e1060621e9f1f0e690af85`. The host workflow pins that candidate and retains the live 4.6.4 Station baseline for upgrade checks. Neither main branch nor deployment is changed.
