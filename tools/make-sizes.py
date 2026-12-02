"""Smaller copies of the big photos, so a phone downloads the size it shows.

Every photo in img/ (and its folders) that is at least 1000 pixels wide gets name-640.webp, and name-1280.webp
when it is wider than 1280. build.mjs finds them and gives each <img> a srcset. Run it again after adding or
replacing a photo; copies that are already there are made again from the current photo.

    python tools/make-sizes.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'img'
SIZES = (640, 1280)

for photo in sorted(ROOT.rglob('*.webp')):
    if photo.stem.endswith(tuple(f'-{n}' for n in SIZES)):
        continue
    with Image.open(photo) as im:
        if im.width < 1000:
            continue
        for n in SIZES:
            if im.width <= n:
                continue
            small = im.resize((n, round(im.height * n / im.width)), Image.LANCZOS)
            out = photo.with_name(f'{photo.stem}-{n}.webp')
            small.save(out, 'WEBP', quality=80, method=6)
            print(out.relative_to(ROOT.parent), f'{out.stat().st_size // 1024} KB')
