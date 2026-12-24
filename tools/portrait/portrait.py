"""Packs the photo for the drops: colour on top, depth below, black where there is nothing. python portrait.py photo.jpg depth.png out.webp"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

COLS, ROWS = 364, 391
photo = Image.open(sys.argv[1]).convert('RGB')
k = photo.width / 600
photo = photo.crop([round(v * k) for v in (0, 14, 600, 659)]).resize((COLS, ROWS), Image.LANCZOS)

# The backdrop is white and touches the top and both sides above the shoulders.
flood = photo.filter(ImageFilter.GaussianBlur(0.6)).copy()
for x in (0, COLS // 4, COLS - COLS // 4, COLS - 1): ImageDraw.floodfill(flood, (x, 0), (255, 0, 255), thresh=70)
f = np.asarray(flood).astype(int)
mask = ~((f[..., 0] == 255) & (f[..., 1] == 0) & (f[..., 2] == 255))
mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MedianFilter(5))) > 127

# The depth map covers columns 11 to 351 and rows 3 to 361 of the grid. Its edges carry on outside.
depth = Image.open(sys.argv[2]).convert('L').resize((340, 358), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
depth = np.pad(np.asarray(depth), ((3, 30), (11, 13)), mode='edge').astype(float)
y = np.arange(ROWS)[:, None]
depth *= 1 - 0.32 * np.clip((y - 249) / 26, 0, 1)
depth = np.where(mask, np.clip(depth, 24, 255), 0)

c = np.asarray(photo).astype(float) / 255
soft = np.asarray(photo.filter(ImageFilter.GaussianBlur(2.2))).astype(float) / 255
c = np.clip(c + (c - soft) * 0.7, 0, 1)
c = np.where(mask[..., None], c, 0)
out = np.vstack([(c * 255).astype(np.uint8), np.repeat(depth.astype(np.uint8)[..., None], 3, 2)])
Image.fromarray(out).save(sys.argv[3], quality=92, method=6)
print(out.shape, 'drops', int(mask.sum()))
