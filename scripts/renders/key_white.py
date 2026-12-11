"""
Key a product render on a plain white background to a transparent WebP for the landing hero.
  python scripts/renders/key_white.py <in.png> <out.webp>

Plain colour-to-alpha against white leaves every light pixel *inside* the object (screens, highlights, grey
plastics) semi-transparent, so text behind the render shows through it. So: colour-to-alpha only in a thin
band at the silhouette edge (soft, no white fringe); everything inside the silhouette is fully opaque with
its original colour. Background enclosed by the object (true gaps) is pure white, so it stays transparent.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert("RGB")).astype(np.float64) / 255

# colour-to-alpha against white: the minimum alpha that reproduces each pixel over white
c2a = np.clip((1 - a).max(-1), 0, 1)
c2a[c2a < 2 / 255] = 0
safe = np.where(c2a > 0, c2a, 1)[..., None]
c2a_rgb = np.clip((a - (1 - c2a)[..., None]) / safe, 0, 1)

# silhouette = anything visibly not white; interior = silhouette eroded by 2 px (the soft edge band)
sil = Image.fromarray(((c2a > 0.06) * 255).astype(np.uint8))
interior = np.asarray(sil.filter(ImageFilter.MinFilter(5))) > 0

alpha = np.where(interior, 1.0, c2a)
rgb = np.where(interior[..., None], a, c2a_rgb)
out = np.dstack([rgb, alpha])

ys, xs = np.where(alpha > 0.02)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max(), ys.max()
pad = int(0.04 * max(x1 - x0, y1 - y0))
x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
x1, y1 = min(a.shape[1] - 1, x1 + pad), min(a.shape[0] - 1, y1 + pad)
img = Image.fromarray((out[y0:y1 + 1, x0:x1 + 1] * 255 + 0.5).astype(np.uint8), "RGBA")
img.thumbnail((1000, 1000), Image.LANCZOS)
img.save(dst, "WEBP", quality=88, method=6)
print(img.size)
