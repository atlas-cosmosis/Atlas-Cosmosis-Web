## 4.6.5 pre-release

- Integrate the audited responsive header, tab, contrast, canvas and expedition-home fixes.
- Keep Media Literacy headers and answer controls visible; contain reading panels and reset panel scroll between cases.
- Correct Dino preview proportions and Atlas Quest viewport-height fallbacks.
- Consolidate repeated game CSS in the existing shared shell (first pass; further consolidation remains).
- Cache the original Cosmos WebP assets, honour OS reduced motion, and retain OGG-only audio.
- Deploy from the normal app source tree with exact package, offline inventory and Supply Station pins.

# Atlas Cosmosis 4.6.3 (Pre-release) · revision 12 · 1 January 2027

- Fixed the Expeditions shelf spacing beneath the paused immersive bar at portrait and landscape sizes.
- Preserved square Cosmos artwork on the Space Navigation Home; wrapped the Knowledge Archive letter strip on portrait screens and kept its tabs in bounds.
- Kept Arcade setup controls from covering explanatory text; the save action is reachable by scrolling the dialog.
- Retested all 10 official expedition packages across nine viewport sizes, including lesson renders, game exits, offline reopen, update journeys and saved progress. DINO101 1.0.8 and HYDR311 1.0.3 passed exact update checks.

# Atlas Cosmosis v4.5.6 (Pre-release) (2026-12-30)

- Standardised all six expedition hubs on a responsive shared orbital layout and shared navigation art, preserving the optional Anatomy Lab node.
- Refined Carbon Corridor plume and impact presentation, Basin Run contextual touch prompts, and Trophic Pulse controls.
- Added structured Supply Station install confirmations, byte progress and named completion feedback, with distinct expedition cover art.
- Refreshed the Astro Smash cabinet preview with a centred gameplay capture.
- Verified shell integrity, all expedition package pins, lesson diagnostics, touch checks, offline reopen, package installs and exclusive game launches.

## Earlier release notes

# Atlas Cosmosis v4.4.1 (Pre-release) (2026-12-28)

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

# Atlas Cosmosis 4.1.0

* Upgraded `Assets/Shared/GameBridge.js` with universal Pause (`P` key) and accessibility enhancements wired across all 22 Exclusive games and all timed Arcade games (`Astro Smash`, `Lightspeed Quiz`, and `Nova Run`).
* Added `Assets/Shared/ReaderTools.js` with offline `en-AU` Web Speech Read Aloud and inline glossary popovers across all 10 Standard and Hardmode expedition readers.
* Purged retired legacy expeditions (`CHEY`, `GEPL111`, `GEPL311`) from the host runtime and renamed Orbit covers to clean subject names (`environment.webp`, `hydrology.webp`), reducing `Core/OfficialPackages.js` by 49%.
* Consolidated host stylesheets into `Core/HostCore.css` and `Core/HostLayout.css`, introduced `Core/AtlasHooks.js` lifecycle hooks, and cleaned up 550 version-suffixed host symbols.
* Externalized all 10 Arcade cabinet preview images from inline base64 into lazy-loaded `Assets/Arcade/*.webp` files, cutting `Core/GamePresentation.js` by nearly half and reducing runtime JS heap usage.

# 4.0.0 internal candidate 6

* Swapped starter soundtrack: **Pretty Little Lies** is now built into the base Cosmic Radio library, while **Creature Comforts** joins **Vintage** in the optional **Lo-Fi Starter** pack. Added track deduplication so existing owners of the earlier Lo-Fi Starter pack never see duplicate tracks.
* Upgraded the seven-tap night sky to an interactive free-tracing constellation canvas (mouse, touch and keyboard, with Undo/Clear, zero penalties and reduced-motion support) that reveals **The Great Tabby** and awards its hidden secret mission patch once solved.
* Added a hidden secret mission patch for witnessing **Purrora Australis** on the thirteenth tap; both secret patches remain hidden until earned and persist across reloads and profile backups.
* Removed Python/terminal instructions from learner installation guidance: portable copies open `Atlas.html` directly, and browser PWA installation uses an authorised HTTPS host.
* Candidate 5 corrections included: fixed portrait `390×844` navigator overflow with immersive reminder, raised Solar Parchment accent contrast to `#b54f06` (`5.14:1` white-on-accent), improved Supply Station update detection for legacy/unverified packs, replaced the generic Music tab icon with the Cosmos radio emblem, and enforced theme/radio ID and ribbon validation in `Hub/tools/catalog.py`.

# 4.0.0 internal candidate 3

* Added escalating Courier traffic and two impact stages before destruction.
* Updated Navigator returns, tickets, planet selection, Supply Station and Settings.
* Added source warnings and strict offline controls.
* Isolated community data from package-supplied scripts and updated game presentation.
* Retained separate handling for verified Anatomy content. Check README.md before importing older packages.

# 4.0.0 internal candidate 2

* Check available storage before downloading a release.
* Identify missing offline files and offer a fresh installation.
* Open the shared Expeditions hub from Supply Station.
* Run Launch.py on a local computer with Python 3.9 or newer.
See README.md for local and hosted installation.

# Atlas Cosmosis 3.9.9

This internal Starter accompanies the universal development kit.

* Generated expeditions use registered cover artwork and theme colours.
* Generated Arcade games use the host artwork, sound and exit controls.
* Suggested game breaks check the fragments required by each game.
* The Starter contains Flight School. Install other compatible expeditions
  through Supply Station.
* Back up progress and keep installation ZIPs before changing versions.

The development kit contains validation and offline integration tests. Physical
audio, touch hardware and low-spec tablet performance still need acceptance.

## Revision 8
* Cosmic Courier uses the shared Cosmos spacecraft and updated preview.
* Reduced repeated rendering work and removed unused code and duplicate timers.
* Fixed appearance initialisation in embedded expedition frames.
* Browser and compiler checks passed on the internal candidate.

## Gatekeeper review

Manual radio and expedition replacement clears stale catalogue hashes.
The companion compiler requires both editions for full courses and preserves
the authored text colour. See the Universal Dev Kit for verification details.
