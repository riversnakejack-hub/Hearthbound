"""Hearthbound Art Pipeline: Chroma-Key Sprite Cleaner & RPG Icon Normalizer.

Processes:
1. assets-raw/sprites/*.png -> public/assets/sprites/*.png
   - Samples outer border background color (designed for solid #FF00FF chroma key)
   - Performs 8-connected border flood-fill to strip background cleanly without eating interior colors
   - Removes magenta/chroma fringe spill on semi-edge pixels
   - Crops tight bounding box, adds slight padding, and scales to target standee height (default 256px)

2. assets-raw/icons/*.png -> public/assets/icons/*.png
   - Center-crops to 1:1 square and Lanczos-resizes to crisp 128x128 RPG icons
"""

from __future__ import annotations

from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
RAW_SPRITES_DIR = ROOT / "assets-raw" / "sprites"
RAW_ICONS_DIR = ROOT / "assets-raw" / "icons"
OUT_SPRITES_DIR = ROOT / "public" / "assets" / "sprites"
OUT_ICONS_DIR = ROOT / "public" / "assets" / "icons"

TARGET_SPRITE_HEIGHT = 256
# Long, low pieces such as garlands would otherwise come out enormous
MAX_SPRITE_WIDTH = 512
TARGET_ICON_SIZE = 128


def sample_border_color(rgb: np.ndarray) -> np.ndarray:
    """Estimate background color from the four 12x12 image corners."""
    h, w, _ = rgb.shape
    patch = max(4, min(12, h // 10, w // 10))
    corners = np.concatenate(
        [
            rgb[:patch, :patch].reshape(-1, 3),
            rgb[:patch, w - patch :].reshape(-1, 3),
            rgb[h - patch :, :patch].reshape(-1, 3),
            rgb[h - patch :, w - patch :].reshape(-1, 3),
        ],
        axis=0,
    )
    return np.median(corners, axis=0).astype(np.float32)


def clean_standee_sprite(src: Path, dst: Path, tolerance: float = 82.0) -> None:
    img = Image.open(src).convert("RGBA")
    arr = np.array(img, dtype=np.float32)
    h, w, _ = arr.shape
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3].copy()

    bg = sample_border_color(rgb)
    dist = np.linalg.norm(rgb - bg[None, None, :], axis=2)

    # Also detect strong magenta-like pixels along connected exterior + enclosed magenta loops
    is_magenta_bg = (bg[0] > 170) and (bg[2] > 170) and (bg[1] < 110)
    if is_magenta_bg:
        magenta_score = np.minimum(rgb[:, :, 0], rgb[:, :, 2]) - rgb[:, :, 1]
        bg_candidate = (dist < tolerance) | (magenta_score > 65.0)
        interior_chroma_seeds = (magenta_score > 115.0) & (dist < 105.0)
    else:
        bg_candidate = dist < tolerance
        interior_chroma_seeds = np.zeros((h, w), dtype=bool)

    visited = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    for x in range(w):
        for y in (0, h - 1):
            if bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bg_candidate[y, x] and not visited[y, x]:
                visited[y, x] = True
                queue.append((y, x))

    # Seed any enclosed interior chroma pockets (e.g., between staff, cloak, or lantern ring)
    seed_ys, seed_xs = np.where(interior_chroma_seeds & (~visited))
    for sy, sx in zip(seed_ys.tolist(), seed_xs.tolist()):
        visited[sy, sx] = True
        queue.append((sy, sx))

    while queue:
        cy, cx = queue.popleft()
        for ny in (cy - 1, cy, cy + 1):
            if ny < 0 or ny >= h:
                continue
            for nx in (cx - 1, cx, cx + 1):
                if nx < 0 or nx >= w or visited[ny, nx]:
                    continue
                if bg_candidate[ny, nx]:
                    visited[ny, nx] = True
                    queue.append((ny, nx))

    alpha[visited] = 0.0

    # Soften 1px fringe adjacent to removed background + magenta despill
    padded = np.pad(visited, 1, mode="constant", constant_values=True)
    touches_bg = (
        padded[:-2, 1:-1]
        | padded[2:, 1:-1]
        | padded[1:-1, :-2]
        | padded[1:-1, 2:]
        | padded[:-2, :-2]
        | padded[:-2, 2:]
        | padded[2:, :-2]
        | padded[2:, 2:]
    )
    fringe = (~visited) & touches_bg

    if is_magenta_bg:
        # Clamp red/blue spikes on boundary pixels to eliminate pink halo
        rb_avg = (rgb[:, :, 0] + rgb[:, :, 2]) * 0.5
        excess = np.maximum(0.0, rb_avg - rgb[:, :, 1] - 28.0)
        fringe_mask = fringe & (excess > 0.0)
        rgb[fringe_mask, 0] = np.minimum(rgb[fringe_mask, 0], rgb[fringe_mask, 1] + 24.0)
        rgb[fringe_mask, 2] = np.minimum(rgb[fringe_mask, 2], rgb[fringe_mask, 1] + 24.0)
        alpha[fringe & (dist < tolerance * 1.45)] *= 0.45

    out_arr = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    cleaned = Image.fromarray(out_arr, mode="RGBA")

    # Tight crop around opaque content
    bbox = cleaned.getbbox()
    if bbox:
        cleaned = cleaned.crop(bbox)

    # Scale proportionally to TARGET_SPRITE_HEIGHT
    cw, ch = cleaned.size
    if ch > 0:
        scale = min(TARGET_SPRITE_HEIGHT / ch, MAX_SPRITE_WIDTH / cw)
        cleaned = cleaned.resize((max(1, round(cw * scale)), max(1, round(ch * scale))), Image.Resampling.LANCZOS)

    # Add small transparent breathing margin (4px) so WebGL linear filtering never clips edges
    pad = 4
    canvas = Image.new("RGBA", (cleaned.width + pad * 2, cleaned.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(cleaned, (pad, pad))

    dst.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst, "PNG", optimize=True)
    print(f"[sprite] {src.name} -> {dst.relative_to(ROOT)} ({canvas.width}x{canvas.height})")


def normalize_icon(src: Path, dst: Path) -> None:
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    img = img.crop((left, top, left + side, top + side))
    img = img.resize((TARGET_ICON_SIZE, TARGET_ICON_SIZE), Image.Resampling.LANCZOS)

    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "PNG", optimize=True)
    print(f"[icon]   {src.name} -> {dst.relative_to(ROOT)} ({TARGET_ICON_SIZE}x{TARGET_ICON_SIZE})")


def list_images(folder: Path) -> list[Path]:
    if not folder.exists():
        return []
    return sorted(
        p for p in folder.iterdir()
        if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
    )


def main() -> None:
    OUT_SPRITES_DIR.mkdir(parents=True, exist_ok=True)
    OUT_ICONS_DIR.mkdir(parents=True, exist_ok=True)

    sprites = list_images(RAW_SPRITES_DIR)
    icons = list_images(RAW_ICONS_DIR)

    if not sprites and not icons:
        print("No raw image assets found in assets-raw/sprites or assets-raw/icons.")
        return

    for src in sprites:
        clean_standee_sprite(src, OUT_SPRITES_DIR / f"{src.stem}.png")

    for src in icons:
        normalize_icon(src, OUT_ICONS_DIR / f"{src.stem}.png")


if __name__ == "__main__":
    main()
