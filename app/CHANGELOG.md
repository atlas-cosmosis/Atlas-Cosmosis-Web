## 4.6.5 pre-release

- Integrate the audited responsive header, tab, contrast, canvas and expedition-home fixes.
- Keep Media Literacy headers and answer controls visible; contain reading panels and reset panel scroll between cases.
- Correct Dino preview proportions and Atlas Quest viewport-height fallbacks.
- Consolidate repeated game CSS in the existing shared shell (first pass; further consolidation remains).
- Cache the original Cosmos WebP assets, honour OS reduced motion, and retain OGG-only audio.
- Deploy from the normal app source tree with exact package, offline inventory and Supply Station pins.

## 4.6.4 pre-release

- Integrate Earth Lab EL3 and Dino Roam terrain, collision and enemy progression.
- Correct GEO101 map coordinates, touch sorting and Trade Wind Runner gate completion.
- Expand Cosmos to fit the shared CWN presenter space.

## 4.6.3 pre-release · revision 12 · 1 January 2027

- Restored safe spacing below the immersive reminder on the Expeditions shelf so its heading and More expeditions action clear the fixed utility controls.
- Kept the Cosmos hub avatar square at portrait tablet sizes; wrapped Knowledge Archive A–Z controls and kept the section tabs within narrow portrait widths.
- Removed the sticky Arcade setup action that covered the Your Expeditions helper text. The dialog now scrolls to expose its save action.
- Regenerated the offline shell inventory ID as a 16-character content hash and refreshed all file pins.
- Verified all 10 official catalogue packages, 9 responsive viewports, lesson and game journeys, offline restore, package updates, and progress retention. DINO101 1.0.8 and HYDR311 1.0.3 both pass update checks from their previous versions.

## 4.5.6 pre-release · release candidate · 30 December 2026

- Carry forward the verified 4.5.5 UAT fixes for Supply Station package imports, expedition deletion and restore, PWA update sizing and repair, reader and consent layouts, and narrow-screen flows.
- Publish as a pre-release for continued UAT; 5.0.0 remains the public release target.


- Accept the five verified Supply Station ZIPs from the local expedition picker and recognise their approved manifests during local folder import and restore.
- Return from the reader to Data & storage when managing an installed expedition. Guard removal and reset against profile conflicts, preserve notes, and make Escape cancel confirmation.
- Settle restore requests that arrive while a package is being verified.
- Calculate the offline download size from the shell inventory. Check for other Atlas windows before staging and retain the active cache during repair.
- Keep Supply Station confirmation controls in view. Restore its Manage offline app button and apply search within the selected category.
- Reflow the community reader header and compact hub at narrow widths. Clear the previous status message when opening a reader.

## v4.4.3 (Pre-release) (2026-12-28)
- Switched startup IndexedDB package discovery to key-only inventory (getAllKeys) with bounded background verification and per-course ensureReady prioritisation so Flight School launches without waiting for large installed package blobs.
- Deferred loading of Core/CommunityRuntime.js and Core/ExpeditionRenderers.js (~918 KiB combined) until first consumer use via AtlasDeferredRuntime while keeping both files tracked in shell.json for offline Service Worker caching.
- Added safe notes-serialisation caching and a preference-only fast commit path in Core/AtlasRuntime.js, cutting 1,000,000-character preference saves from 3.894 ms median to 0.067 ms median while preserving atomic head swap, stale-head conflict checks, and rollback.
- Removed proven zero-reference dead code (previewCard, pilotArt, removedCardsKey, and _unusedLegacyRequireLandscape) while retaining paintGameStars as a compatibility alias.

## v4.4.2 (Pre-release) (2026-12-28)
- Isolated IndexedDB package restoration per record so stale, unreadable, or temporarily blocked saved copies never hide healthy expeditions or Flight School, and surfaced persistent recovery rows in Expeditions and Supply Station with Retry, Select replacement, Open Supply Station, and Remove copy actions.
- Hardened single-course replacement to verify expected system and edition identities, use targeted non-destructive storage writes, serialise overlapping install/retry/remove operations with per-course generation checks, and capture scanRegistry5.lastError on every rejection.
- Added schema-aware, idempotent migration for legacy ANAT101:biodefence scores, patch identities, review records, and replay history to ANAT101:dr-cosmos at startup and during backup import without blocking future legacy backup restores.

## v4.4.1 (Pre-release) (2026-12-28)
- Redesigned the Supply Station hero and unified single-ring themed buttons across all themes with consistent toolbar icon rest states in Classic and Orbit navigation.
- Fixed Classic navigation responsive layout and touch padding so the floating toolbar sits flush right and tabs stay single-line in tablet landscape while wrapping cleanly in portrait with zero overlap.
- Fixed the Anatomy Lab Hardmode OTA loader bridge and cleaned remaining legacy labels in the 3D Anatomy Viewer.
- Fixed Cosmos Town Planner empty initial image state before artwork assignment.
- Refreshed Pan-galactic Drift (v1.2) and Prism Nebula (v1.2) themes, added 3 new mission patches, set default audio volume to 40%, added portrait Settings Back navigation, and verified 100/100 unique SIM users across 18 viewports, 90 online Supply Station installs, and 10 strict offline installs.

## v4.4.0 (Pre-release) (2026-12-27)
- Split distribution into base Atlas Cosmosis (bundling Cosmos Flight School only) plus 5 standalone Supply Station expedition packages (ANAT101, ECOL101, ENVR111, HYDR311, PLAN121).
- Renamed ANAT101 from Anatomy to Intro to Human Anatomy across expedition headers, titles, and knowledge indices, and updated its Ticket Desk accent to emerald green (#1fb56f) without !important overrides.
- Fixed Supply Station category tabs, cross-category search filtering, and stale Navigator dataset handlers so opening a section starts on the right tab while search finds supplies across all categories.
- Completed all 21 on-device UAT fixes across host navigation, shared Newsroom and Audit Desk kits, and exclusive games (including Trophic Pulse node removal and connection severing).
- Fixed DataView 32-bit helpers in ZIP unpacking and SHA-256 verification and synced all 6 Package.json manifests and OfficialPackages.js hashes for clean Supply Station installation.
- Visible pre-release build badge shows v4.4.0 (Pre-release) ahead of the official 5.0 public release.

## v4.3.0 (2026-12-27)
- Standardized all 5 Cosmos World News games onto shared NewsroomKit.js + NewsroomShell.css (5 bulletins per shift, 25 stories each, quoted on-air broadcast lines, live scrolling ticker, custom SVG/evidence exhibits).
- Standardized all 3 Audit Desk games onto shared AuditDeskKit.js + AuditDeskShell.css (5 dossiers per shift, 25 dossiers each, 56px tablet stamp buttons, custom SVG exhibits, automatic 0% Fail Popup and Shift Complete modal).
- Pinned Exit and Pause into a non-wrapping top-right .atlas-shell-actions cluster across all 26 exclusive games and removed all manual postMessage exit wrappers in favour of AtlasGameBridge.exit().
- Deepened shallow pools (Offset Syndicate 18 events, Canopy Web 8 ecosystems, Cosmos Town Planner 10 precincts), enabled Universal Pause on all timed games, and fixed missionBrief startup ID mismatches.
- Purged 728 legacy versioned code symbols (*31, *32, *33, *331, *6b) while preserving all legitimate 32-bit names (crc32, adler32, uint32, u32, use32) and deleted 2 orphaned 0-reference files.
- Extracted 4x-duplicated inline base64 expedition figures into per-expedition Assets/Figures/*.webp files (3.50 MB JS/HTML parse reduction, 2.84 MB net disk saved, zero expedition files added to base Atlas Cosmosis).
- Stripped non-accessibility !important CSS locks across exclusive games and host CSS and capped heavy backdrop-filter blurs to <=6px.

# Atlas Cosmosis Changelog

## v4.2.2 (2026-12-27) - Pre-UAT Master Overhaul
- Completed all 28 UAT Fix Queue items across host UI, expedition readers, and all 26 exclusive games.
- Executed full zero-version code and CSS identifier cleanup (608 symbols across 83 files) plus reusable component audit.
- Added shared Assets/Shared/SoundFX.js (45% default Music and Sound FX) and hardened CanvasKit.js shared particle/shockwave pools.
- Added optional custom SVG mission patches (iconSvg, shape, event condition) and registered 13 approved custom patches across ANAT101, ENVR111, HYDR311, ECOL101, and PLAN121.
- Renamed ENVR111 to Planet Under Pressure, replaced all 5 ENVR111 Arcade previews with real 480x270 gameplay screenshots, and added 12 Emerald ecological SVG schematics to ECOL101.
- Overhauled ANAT101 (dr-cosmos 5-round shift & 30-case pool with zero fake inline patches, microcosmos physical approaching gates & invulnerable warp burst, neural-override full-height 2x4 portrait layout) and ENVR111/HYDR311/PLAN121/ECOL101 zero-scroll responsive layouts.
- Verified via live headless Chrome across 1024x768 & 768x1024 (0 overflows, 0 header overlaps, 0 broken images, 0 JS errors, 40/40 user simulation PASS).
## 4.6.2c pre-release audit pass

- HYDR311 1.0.2 preserves landscape game canvas proportions and fits Basin Run mode controls on narrow screens.
- First-run custom settings now preview font, size, theme, motion, sound and music immediately, and restore the previous settings if setup closes without saving.
- Supply Station moves Install .zip to the catalogue header row and evens out the mobile filter controls.
- Short landscape dialogs and immersive reminder are compacted; coarse-pointer controls receive larger hit areas.
- Deployment remains pending full browser and touch-device verification.
