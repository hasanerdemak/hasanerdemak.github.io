"""Turns the baked floats into cube-root encoded WebP, full size and half size."""
import glob
import json
import os
import sys

import numpy as np
from PIL import Image

out = sys.argv[1]; os.makedirs(out, exist_ok=True)
S = {'day': 3.0, 'night': 1.5}
for f in sorted(glob.glob('out/*.npy')):
    name = os.path.basename(f)[:-4]; light = name.split('-')[1]
    a = np.load(f).astype(np.float32)[::-1]
    print(name, 'mean', a.mean().round(4), 'p50', np.percentile(a[::7, ::7], 50).round(4), 'p99', np.percentile(a[::7, ::7], 99).round(3), end=' ')
    im = Image.fromarray((np.clip(a / S[light], 0, 1) ** (1 / 3) * 255 + 0.5).astype(np.uint8))
    n = im.width
    # Lamp light is soft, so the night set carries half the detail.
    big = n if light == 'day' else n // 2
    for tag, size, q in (('', big, 82), ('-s', min(big, n // 2) if n > 2048 else n // 2, 78)):
        p = f'{out}/{name}{tag}.webp'; (im if size == n else im.resize((size, size), Image.LANCZOS)).save(p, quality=q, method=6)
        print(size, os.path.getsize(p) // 1024, 'KB', end=' ')
    print()
