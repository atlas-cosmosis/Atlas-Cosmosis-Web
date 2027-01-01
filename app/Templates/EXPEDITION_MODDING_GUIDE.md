# Atlas Cosmosis Expedition Templating & Modding Guide

Use this guide and the `Templates/ExpeditionStarter/` folder to author or mod an expedition cleanly without duplicating host code or introducing cross-expedition leftovers.

## 1. Required Folder Layout

```
Expeditions/<CODE>/
  ExpeditionConfig.js      # Palette tokens, stations, cover art, exclusive list
  Knowledge-base.js        # Base curriculum (planets, pages, bank, customGames)
  Knowledge-hardmode.js    # Hardmode curriculum (same schema, deeper rigor)
  Expedition.html          # Base reader
  Hardmode.html            # Hardmode reader
  Package.json             # File manifest & SHA-256 hashes
  Exclusive/
    <game-slug>.html       # Self-contained exclusive games
```

## 2. Shared Assets to Reuse (Never Copy-Paste)

- **Exclusive Game HUD & Portrait Guard**: Link `../../../Assets/Shared/ExclusiveGameShell.css` in every exclusive game instead of duplicating pause-button or rotate-guard CSS.
- **Host Communication Bridge**: Link `../../../Assets/Shared/GameBridge.js` for score reporting, settings sync, and modal return.
- **Expedition Reader Helper**: Link `../../Assets/Shared/ExpeditionReaderShell.css` and `../../Assets/Shared/ExpeditionReaderShell.js` to apply theme tokens and validate quiz grading.
- **Shared Canvas & Ship Utilities**: Reuse `Assets/Shared/CanvasKit.js`, `Assets/Shared/Ship.js`, and `Assets/Shared/Theme.js`.

## 3. Strict Curriculum Schema Rules

- **Numeric Answer Indices Only**: Every `page.answer` and every `page.diagnostic.answer` MUST be a 0-based integer (`0` to `options.length - 1`), never a string.
- **Valid Planet Links**: Every `page.planetId` MUST match an `id` inside `planets`.
- **Glossary Bank**: Every `bank` entry MUST include non-empty `pageId`, `term`, and `meaning`.
- **Writing Style**: Avoid em dashes and en dashes; keep copy crisp, concrete, and accessible.

## 4. Artwork Standards

- **Expedition Cover Art (`Assets/Orbit/<slug>.webp`)**: 512x512 WebP in the flat 2D editorial Risograph screenprint style matching `anatomy.webp`, `hydrology.webp`, `environment.webp`, `ecology.webp`, and `planning.webp` (no 3D glossy renders or photo collages).
- **Arcade Cabinet Previews (`Assets/Arcade/<slug>.webp`)**: Real `480x270` dark-UI gameplay screenshots captured directly from the live playable game in headless Chrome (never abstract mockups or stock art).

## 5. Pre-UAT Automated QA Gate

Before packaging or submitting any expedition or core change, run the full automated QA suite:

```bash
bash Tools/qa/run_all.sh
```

This single command runs:
1. `node Tools/qa/lint_datasets.js` (syntax check + `.dataset.*` vs `data-*` pairing lint)
2. `node Tools/qa/validate_expedition.js` (every planet, page, primary/diagnostic numeric answer, glossary term, and relative asset link across all expeditions)
3. `python3 Tools/qa/run_platform_e2e.py` (live headless Chrome E2E across all host views, Settings tabs, Classic Arcade, all 26 Exclusive games, and all 12 readers)
4. `python3 Tools/qa/run_30user_sim.py` (30-persona live headless Chrome simulation across ages, abilities, viewports, themes, and all 6 expeditions)


## Custom Mission Patches (Optional SVG Motifs)

Every expedition can register its own optional mission patches via `customPatches` in `Knowledge-base.js` / `Knowledge-hardmode.js`. Base **Atlas Cosmosis** renders each patch inside the native `insignia()` frame and awards it once via the host pop-up (never draw fake inline patches inside games).

Supported `condition` values:
- `"complete"`: Awarded when the game reports a winning completion.
- `"perfect"`: Awarded when `correct === total` on a winning completion.
- `"event"`: Awarded once when the game calls `AtlasGameBridge.triggerPatch("<id>")`.
