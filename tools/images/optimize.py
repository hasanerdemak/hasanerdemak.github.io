"""Writes the web copies of project screenshots.

    python tools/images/optimize.py <project id> <image> [<image> ...]

Each image becomes public/images/projects/<project id>-<n>-640.webp and -1280.webp, in the order given.
"""
import sys
from pathlib import Path

from PIL import Image

TARGET = Path(__file__).resolve().parents[2] / 'public' / 'images' / 'projects'

project, *sources = sys.argv[1:]
TARGET.mkdir(parents=True, exist_ok=True)
for n, source in enumerate(sources, 1):
    image = Image.open(source).convert('RGBA')
    for width in (640, 1280):
        copy = image.copy()
        copy.thumbnail((width, width * 2))
        copy.save(TARGET / f'{project}-{n}-{width}.webp', quality=82, method=6)
