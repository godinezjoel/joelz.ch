"""Turn a mountain photo into the grain tone map for the About page range.

    python scripts/make-range-tone.py <photo> public/images/about-range-tone.webp

The output is a grayscale map: white = paper, black = full ink. GrainRange.jsx
turns it into random ink dots at runtime, so the darkness of each spot sets
how dense the grain is there. What this does to the photo:

1. Sky mask: per column, walk down from the top while the colour stays close
   to the sky; the first pixels that leave it are the ridge. Sky = paper.
2. Local contrast, then a tone curve: lit snow stays almost paper, shadowed
   rock (the Eiger north face) becomes dense grain.
3. Crest: a little extra grain right under the silhouette, so white summits
   still read against white paper without drawing an outline.
4. Crop: from just above the highest summit, ROWS rows down. The fade into
   the paper is done at runtime, so it fits any box height.

Needs Pillow and numpy. Tuned for a clear-sky photo, 1920 px wide.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

ROWS = 340          # rows kept below the top of the crop
SKY_STEP = 40       # colour distance (sum of RGB) that counts as "not sky"
LOCAL = 0.9         # local contrast strength
HI, LO = 226, 40    # luminance that maps to paper / to full ink
GAMMA = 1.6         # > 1 keeps the mid-tones light
FLOOR, TMAX = 0.04, 0.86  # grain density for lit snow / darkest rock
CREST = 0.42        # extra density right under the ridge line
CREST_PX = 2.4      # how quickly that extra density fades (px)


def ridge_line(im):
    h, w, _ = im.shape
    ridge = np.zeros(w, np.int32)
    for x in range(w):
        col = im[:, x]
        sky = col[:20].mean(0)
        run = 0
        for y in range(20, h):
            if np.abs(col[y] - sky).sum() > SKY_STEP:
                run += 1
                if run == 3:
                    ridge[x] = y - 2
                    break
            else:
                run = 0
                sky = sky * 0.85 + col[y] * 0.15  # follow the sky's gradient
    pad = np.pad(ridge, 2, mode='edge')  # despeckle: median of 5 columns
    return np.median(np.stack([pad[i:i + w] for i in range(5)]), 0).astype(np.int32)


def main(src, out):
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    ridge = ridge_line(im)
    top = int(ridge.min()) - 8
    crop = im[top:top + ROWS]
    lum = 0.2126 * crop[..., 0] + 0.7152 * crop[..., 1] + 0.0722 * crop[..., 2]

    blur = np.asarray(
        Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))
    ).astype(np.float32)
    lum = lum + LOCAL * (lum - blur)

    t = np.clip((HI - lum) / (HI - LO), 0, 1) ** GAMMA
    t = FLOOR + (TMAX - FLOOR) * t

    d = (np.arange(crop.shape[0])[:, None] + top) - ridge[None, :]
    t = t + CREST * np.exp(-np.clip(d, 0, None) / CREST_PX)
    t[d < 0] = 0
    t = np.clip(t, 0, 1)

    Image.fromarray(((1 - t) * 255).round().astype(np.uint8), 'L').save(out, quality=74, method=6)
    print(f'{out}: {crop.shape[1]}x{crop.shape[0]}, crop top {top}px, ridge {ridge.min()}-{ridge.max()}px')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
