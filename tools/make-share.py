"""The picture each page shows when its link is shared (1200 x 630), cut from the page's own photo.

build.mjs names them in SHARE, with the words a screen reader says for each. The home page keeps share.jpg.
Run it again after changing a photo below. The number is where the cut sits from top (0) to bottom (1).

    python tools/make-share.py
"""
from pathlib import Path
from PIL import Image

IMG = Path(__file__).resolve().parent.parent / 'img'
W, H = 1200, 630
CUTS = {
    'share-shop.jpg': ('shop/kit-finished.webp', 0.62),
    'share-workshops.jpg': ('ig-group.webp', 0.5),
    'share-visit.jpg': ('dani-market.webp', 0.12),
    'share-about.jpg': ('dani-monstera.webp', 0.3),
    'share-gallery.jpg': ('ig-globe.webp', 0.5),
}

for name, (photo, y) in CUTS.items():
    with Image.open(IMG / photo) as im:
        im = im.convert('RGB')
        scale = max(W / im.width, H / im.height)
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        left = (im.width - W) // 2
        top = round((im.height - H) * y)
        im.crop((left, top, left + W, top + H)).save(IMG / name, 'JPEG', quality=82, optimize=True, progressive=True)
        print(name, f'{(IMG / name).stat().st_size // 1024} KB')
