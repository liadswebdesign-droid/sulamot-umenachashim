"""Turn docs-local/art-raw into the app's WebP files (public/art). Run: ~/.claude/venv/bin/python -I tools/art.py"""
from PIL import Image
import numpy as np, os
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = R + '/docs-local/art-raw/', R + '/public/art/'

def load(p):
    im = np.array(Image.open(p).convert('RGBA'))
    a = im[..., 3].astype(int)
    a[a < 24] = 0
    lab, n = ndimage.label(a > 0)           # drop stray specks left by the background removal
    if n:
        size = ndimage.sum(a > 0, lab, range(1, n + 1))
        a[np.isin(lab, 1 + np.flatnonzero(size < 250))] = 0
    im[..., 3] = a
    return im

def box(a):
    ys, xs = np.where(a > 0)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

def save(im, path, size, q=84):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.resize((size, size), Image.LANCZOS).save(path, 'WEBP', quality=q, method=6)
    print(os.path.relpath(path, R), os.path.getsize(path) // 1024, 'KB')

def square(arr, pad=0.03):
    x0, y0, x1, y1 = box(arr[..., 3])
    c = Image.fromarray(arr).crop((x0, y0, x1, y1))
    s = int(max(c.size) * (1 + 2 * pad))
    o = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    o.paste(c, ((s - c.width) // 2, s - c.height - int(s * pad)))
    return o

def gap(profile):
    """Middle of the emptiest stretch near the centre."""
    n = len(profile); lo, hi = int(n * .38), int(n * .62)
    m = profile[lo:hi].min(); idx = np.flatnonzero(profile[lo:hi] == m) + lo
    print('   split at', int(np.median(idx)), 'of', n, 'pixels on the line:', int(m))
    return int(np.median(idx))

for who in 'fm':                            # hosts keep one shared frame, so moods do not jump
    for mood in ('idle', 'think', 'happy', 'laugh', 'wow', 'sleep'):
        p = f'{RAW}hosts/{who}-{mood}.png'
        if os.path.exists(p): save(Image.fromarray(load(p)), f'{OUT}hosts/{who}-{mood}.webp', 640)
        else: print('missing', p)
k = 0
for s in (1, 2, 3):
    im = load(f'{RAW}babies/sheet-{s}.png'); on = im[..., 3] > 0
    cx = gap(on.sum(0))
    parts = []
    for col in (im[:, :cx], im[:, cx:]):
        cy = gap((col[..., 3] > 0).sum(1)); parts.append((col[:cy], col[cy:]))
    for cell in (parts[0][0], parts[1][0], parts[0][1], parts[1][1]):
        k += 1; save(square(cell), f'{OUT}babies/baby-{k:02d}.webp', 360)
ic = square(load(RAW + 'babies/icon.png'), .12)
for n in (180, 192, 512):
    bg = Image.new('RGBA', ic.size, '#FDF3E1'); bg.alpha_composite(ic)
    bg = bg.convert('RGB').resize((n, n), Image.LANCZOS); bg.save(f'{OUT}icon-{n}.png', optimize=True)
