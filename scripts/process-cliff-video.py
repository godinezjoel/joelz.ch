#!/usr/bin/env python3
"""
Convert an AI-generated monochrome ink cliff video (1080x1920, 24 fps, white bg)
into lightweight transparent #0c0c0b WebP assets for joelz.ch's About poster.

Outputs (in public/images/):
  - about-cliff-ink.webp        Full-res Frame 0 still (instant LCP + reduced motion)
  - about-cliff-base.webp       Static cliff with character cutout (shared by all clips)
  - about-cliff-<name>.webp     Anime-rate sprite sheet of only the animated character

Usage:
  python scripts/process-cliff-video.py <input.mp4> --name idle --fps 6 --end-frame 184
"""

import argparse
import glob
import json
import math
import os
import shutil
import subprocess
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Shared poster geometry (in 1080x1920 source video coordinates)
SRC_W, SRC_H = 1080, 1920
CROP_X = 240
POSTER_W, POSTER_H = SRC_W - CROP_X, SRC_H  # 840 x 1920

# Animated character patch bounding box (full video coords)
PX0, PY0, PX1, PY1 = 276, 652, 780, 1396
PW, PH = PX1 - PX0, PY1 - PY0  # 504 x 744

# Character polygon (full video coords): hugs the boy, laptop, dangling feet,
# and leaves plenty of margin above/left for future rare animations (warm hands,
# earbud remote click) while locking the entire ice cliff 100% static.
CHAR_POLY_SRC = [
    (278, 654),
    (778, 654),
    (778, 1114),
    (580, 1122),
    (582, 1352),
    (544, 1392),
    (278, 1392),
]

# Ink colour matching --ink (#0c0c0b) in src/index.css
INK_RGB = (12, 12, 11)


def find_ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    candidates = [
        r"C:\Program Files\Lian-Li\L-Connect 3\x64\ffmpeg.exe",
        r"C:\ffmpeg\bin\ffmpeg.exe",
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    raise FileNotFoundError("ffmpeg not found on PATH or known locations.")


def lum_to_ink_rgba(lum_arr: np.ndarray, upscaled: bool = False) -> np.ndarray:
    """Map grayscale video frame (white bg ~253, black ink ~0) to #0c0c0b RGBA."""
    if upscaled:
        # Tighter S-curve recovers crisp monochrome ink edges after upscaling
        alpha = np.clip((232.0 - lum_arr) / (232.0 - 42.0), 0.0, 1.0)
        alpha = np.power(alpha, 1.15)
    else:
        alpha = np.clip((240.0 - lum_arr) / (240.0 - 24.0), 0.0, 1.0)
        alpha = np.power(alpha, 0.92)
    a_u8 = np.round(alpha * 255.0).astype(np.uint8)
    rgba = np.empty((lum_arr.shape[0], lum_arr.shape[1], 4), dtype=np.uint8)
    rgba[:, :, 0] = INK_RGB[0]
    rgba[:, :, 1] = INK_RGB[1]
    rgba[:, :, 2] = INK_RGB[2]
    rgba[:, :, 3] = a_u8
    return rgba


def load_frame_lum(path: str) -> tuple[np.ndarray, bool]:
    """Load frame grayscale at 1080x1920, upscaling + gently sharpening lower-res 9:16 inputs."""
    img = Image.open(path).convert("L")
    if img.size == (SRC_W, SRC_H):
        return np.array(img, dtype=np.float32), False
    if abs(img.width / img.height - SRC_W / SRC_H) > 0.02:
        raise ValueError(f"Expected 9:16 video, got {img.width}x{img.height}")
    img = img.resize((SRC_W, SRC_H), Image.Resampling.LANCZOS)
    img = img.filter(ImageFilter.UnsharpMask(radius=2.0, percent=150, threshold=4))
    return np.array(img, dtype=np.float32), True


def build_masks():
    mask_img = Image.new("L", (SRC_W, SRC_H), 0)
    ImageDraw.Draw(mask_img).polygon(CHAR_POLY_SRC, fill=255)
    mask_exact = np.array(mask_img) > 127
    # 3px dilated mask for sprite tiles so downsampling never bleeds transparency into seam
    mask_dilated = np.array(mask_img.filter(ImageFilter.MaxFilter(7))) > 127
    return mask_exact, mask_dilated


def find_best_loop_end(paths, f0_lum):
    """Find frame index near the end closest to Frame 0 inside the character box."""
    n = len(paths)
    search_start = max(int(n * 0.85), n - 24)
    best = (1e9, n - 1)
    ref = f0_lum[PY0:PY1, PX0:PX1]
    for idx in range(search_start, n):
        fi, _ = load_frame_lum(paths[idx])
        diff = float(np.abs(fi[PY0:PY1, PX0:PX1] - ref).mean())
        if diff < best[0]:
            best = (diff, idx)
    return best[1]


def stabilize_frame(fi_lum: np.ndarray, ref_cliff: np.ndarray) -> np.ndarray:
    """Align subtle +/-2px Veo camera wobble against Frame 0's static upper cliff."""
    best = (1e9, 0, 0)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            patch = fi_lum[50 + dy : 550 + dy, 620 + dx : 1050 + dx]
            d = float(np.abs(patch - ref_cliff).mean())
            if d < best[0]:
                best = (d, dx, dy)
    _, dx, dy = best
    if dx == 0 and dy == 0:
        return fi_lum
    return np.roll(np.roll(fi_lum, -dy, axis=0), -dx, axis=1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("video", help="Path to source 1080x1920 24fps mp4 video")
    parser.add_argument("--name", default="idle", help="Clip name (default: idle)")
    parser.add_argument("--fps", type=int, default=6, help="Target anime FPS (default: 6)")
    parser.add_argument("--scale", type=float, default=0.8, help="Tile scale factor (default: 0.8)")
    parser.add_argument("--cols", type=int, default=8, help="Sprite sheet columns (default: 8)")
    parser.add_argument("--alpha-quality", type=int, default=65, help="WebP alpha quality (default: 65)")
    parser.add_argument("--end-frame", type=int, default=None, help="Exclusive loop end frame index (auto if omitted)")
    parser.add_argument("--skip-base", action="store_true", help="Do not overwrite still/base cliff WebPs")
    parser.add_argument("--out-dir", default="public/images", help="Output directory")
    args = parser.parse_args()

    ffmpeg = find_ffmpeg()
    os.makedirs(args.out_dir, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            [ffmpeg, "-y", "-i", args.video, os.path.join(tmp, "f_%04d.png")],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        paths = sorted(glob.glob(os.path.join(tmp, "f_*.png")))
        if not paths:
            raise RuntimeError("No frames extracted from video.")

        f0_lum, upscaled = load_frame_lum(paths[0])

        ref_cliff = f0_lum[50:550, 620:1050]
        mask_exact, mask_dilated = build_masks()

        end_idx = args.end_frame if args.end_frame is not None else find_best_loop_end(paths, f0_lum)
        step = max(1, round(24 / args.fps))
        idxs = list(range(0, end_idx, step))
        actual_fps = round(24.0 / step, 3)

        # Save static Frame 0 still and base cliff cutout
        if not args.skip_base:
            still_rgba = lum_to_ink_rgba(f0_lum, upscaled=upscaled)
            still_img = Image.fromarray(still_rgba[:, CROP_X:SRC_W], "RGBA")
            still_path = os.path.join(args.out_dir, "about-cliff-ink.webp")
            still_img.save(still_path, "WEBP", quality=82, alpha_quality=75, method=6)

            base_rgba = still_rgba.copy()
            base_rgba[mask_exact, 3] = 0
            base_img = Image.fromarray(base_rgba[:, CROP_X:SRC_W], "RGBA")
            base_path = os.path.join(args.out_dir, "about-cliff-base.webp")
            base_img.save(base_path, "WEBP", quality=82, alpha_quality=75, method=6)
            print(f"Wrote {still_path} ({os.path.getsize(still_path)/1024:.1f} KB)")
            print(f"Wrote {base_path} ({os.path.getsize(base_path)/1024:.1f} KB)")

        # Pack animated character sprite sheet
        tw = int(round(PW * args.scale))
        th = int(round(PH * args.scale))
        cols = args.cols
        rows = math.ceil(len(idxs) / cols)
        if cols * tw > 4096 or rows * th > 4096:
            print(f"WARNING: sheet {cols*tw}x{rows*th} exceeds 4096px GPU safe limit!")

        sheet = Image.new("RGBA", (cols * tw, rows * th), (*INK_RGB, 0))
        patch_mask = mask_dilated[PY0:PY1, PX0:PX1]

        for k, idx in enumerate(idxs):
            fi_lum, _ = load_frame_lum(paths[idx])
            fi_stab = stabilize_frame(fi_lum, ref_cliff)
            p_rgba = lum_to_ink_rgba(fi_stab[PY0:PY1, PX0:PX1], upscaled=upscaled)
            p_rgba[~patch_mask, 3] = 0
            tile = Image.fromarray(p_rgba, "RGBA")
            if args.scale != 1.0:
                tile = tile.resize((tw, th), Image.Resampling.LANCZOS)
            r, c = divmod(k, cols)
            sheet.paste(tile, (c * tw, r * th))

        sheet_path = os.path.join(args.out_dir, f"about-cliff-{args.name}.webp")
        sheet.save(sheet_path, "WEBP", quality=82, alpha_quality=args.alpha_quality, method=6)

        meta = {
            "name": args.name,
            "src": f"/images/about-cliff-{args.name}.webp",
            "posterWidth": POSTER_W,
            "posterHeight": POSTER_H,
            "patch": {"x": PX0 - CROP_X, "y": PY0, "w": PW, "h": PH},
            "clipPoly": [[x - CROP_X, y] for x, y in CHAR_POLY_SRC],
            "tileWidth": tw,
            "tileHeight": th,
            "cols": cols,
            "rows": rows,
            "frames": len(idxs),
            "fps": actual_fps,
            "sheetWidth": sheet.width,
            "sheetHeight": sheet.height,
            "sizeKB": round(os.path.getsize(sheet_path) / 1024, 1),
        }
        print(f"Wrote {sheet_path} ({meta['sizeKB']} KB)")
        print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
