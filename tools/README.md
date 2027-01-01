# Hearthbound Tools Directory

All supporting tools live here in structured folders (binary downloads are gitignored so the repo stays fast and lightweight).

## 1. Art Pipeline (`tools/art-pipeline/`)
- **Script:** `tools/art-pipeline/process_sprites.py`
- **Python Environment:** Project-local `.venv/` (`Pillow` + `numpy`, pinned in `tools/art-pipeline/requirements.txt`).
- **Usage:**
  ```powershell
  npm run art:process
  ```
  - Reads raw standee sprites from `assets-raw/sprites/` (solid magenta `#FF00FF` or corner-sampled chroma background), performs edge-connected flood-fill background removal + anti-halo magenta despill, trims tight bounds with clean padding, and writes crisp `256px`-tall transparent PNGs to `public/assets/sprites/`.
  - Reads raw square icons from `assets-raw/icons/`, center-crops square, and resizes to crisp `128x128` PNGs in `public/assets/icons/`.

## 2. LDtk Level Editor (`tools/ldtk/`)
- **Source:** Official GitHub release (`deepnight/ldtk` v1.5.3).
- **File:** `tools/ldtk/LDtk-1.5.3-installer.exe` — run once when you're ready to visually paint Zone 2+ layouts and export `.ldtk` JSON directly into `src/data/maps/`.

## 3. Audacity Portable (`tools/audacity/`)
- **Source:** Official GitHub release (`audacity/audacity` 4.0.2 portable x64).
- **Usage:** Launch `tools/audacity/Audacity-4.0.2.263060742[7472497]-x86_64/bin/Audacity4.exe` to trim and crossfade CC0 campfire/rain ambient beds from Freesound.org into seamless `.ogg` loops placed in `public/assets/audio/`.
