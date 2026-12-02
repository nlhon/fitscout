"""Restage SS27 runway cut-outs on a clean studio set modelled on the
reference photo: white back wall with the wordmark, grey skirting line,
pale concrete floor, soft contact shadow."""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

SCR = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
W, H = 1000, 1300
HORIZON = 0.468          # wall / floor line
TOP, FEET = 0.075, 0.955 # head top and feet as fraction of H
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
WORD = 'HOUSE OF NOVA'

LOOKS = [
    ('01_contrast', 9552), ('02_lightning_coat', 9544), ('03_printed_gown', 9539),
    ('04_eclipse_knit', 9581), ('05_fur_bolero_set', 9522), ('06_phoenix_cape_white', 9692),
    ('07_openwork_knit', 9595), ('08_floral_halter_gown', 9699), ('09_tornado_coat', 9606),
    ('10_red_ombre_coat', 9714), ('11_igloo_vest', 9566), ('12_phoenix_cape_black', 9679),
    ('13_cocoon_coat_burgundy', 9528), ('14_black_puffer', 9612), ('15_gold_satin_gown', 9630),
    ('16_printed_wrap', 9515), ('17_white_puffer_trouser', 9659), ('18_white_puffer_scarf', 9635),
]


def background(seed=7):
    rng = np.random.default_rng(seed)
    y = np.linspace(0, 1, H)[:, None]
    x = np.linspace(-1, 1, W)[None, :]
    img = np.zeros((H, W, 3))
    hz = int(HORIZON * H)

    # wall: cool near-white, a touch darker toward the corners and the top
    wall = 243 - 6 * (x ** 2) - 5 * (1 - y / HORIZON) ** 2
    wall = np.broadcast_to(wall, (H, W))
    img[:hz] = np.stack([wall[:hz] - 1, wall[:hz], wall[:hz] + 1.5], -1)

    # floor: warm pale concrete, lighter by the wall, mottled
    fy = (y - HORIZON) / (1 - HORIZON)
    floor = 214 - 16 * fy - 4 * (x ** 2)
    floor = np.broadcast_to(floor, (H, W)).copy()
    mott = ndimage.gaussian_filter(rng.normal(0, 1, (H, W)), (9, 16))
    mott = mott / (np.abs(mott).max() + 1e-6) * 3.5
    blot = ndimage.gaussian_filter(rng.normal(0, 1, (H, W)), 22)
    blot = blot / (np.abs(blot).max() + 1e-6) * 6
    grain = rng.normal(0, 1.6, (H, W))
    floor = floor + mott + blot + grain
    # soft reflected glow from the bright wall just in front of it
    floor += 10 * np.exp(-((y - HORIZON) / 0.05) ** 2)
    # faint expansion joints, closer together toward the back
    for t in (0.14, 0.36, 0.66):
        jy = int((HORIZON + (1 - HORIZON) * t) * H)
        floor[jy:jy + 2] -= 5
    img[hz:] = np.stack([floor[hz:] + 1, floor[hz:], floor[hz:] - 2], -1)

    # skirting band
    sk0, sk1 = hz - int(0.012 * H), hz
    img[sk0:sk1] = [160, 160, 160]
    img[sk0:sk0 + 2] = [196, 196, 196]
    img[sk1 - 2:sk1] = [140, 140, 140]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))


def wordmark(bg):
    d = ImageDraw.Draw(bg)
    size = int(H * 0.045)
    font = ImageFont.truetype(FONT, size)
    track = size * 0.30
    widths = [d.textlength(c, font=font) for c in WORD]
    total = sum(widths) + track * (len(WORD) - 1)
    x = (W - total) / 2
    y = H * 0.018
    for c, w in zip(WORD, widths):
        d.text((x, y), c, font=font, fill=(52, 52, 56))
        x += w + track
    return bg


def cutout(n):
    im = Image.open(os.path.join(SCR, 'ss27', f'{n}.png')).convert('RGBA')
    arr = np.array(im)
    a = arr[..., 3].astype(float)
    a[a < 40] = 0
    a[a > 215] = 255
    lab, k = ndimage.label(a > 60)
    if k > 1:
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, k + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * 0.06])
        keep = ndimage.binary_dilation(keep, iterations=3)
        a[~keep] = 0
    # pull the matte in by a pixel to drop the light curtain fringe, then soften
    a = ndimage.grey_erosion(a, size=(3, 3))
    a = ndimage.gaussian_filter(a, 0.6)
    arr[..., 3] = np.clip(a, 0, 255).astype(np.uint8)
    im = Image.fromarray(arr)
    return im.crop(im.split()[3].getbbox())


def stage(n):
    bg = wordmark(background())
    fig = cutout(n)
    target_h = (FEET - TOP) * H
    s = target_h / fig.height
    if fig.width * s > W * 0.9:
        s = W * 0.9 / fig.width
    fw, fh = round(fig.width * s), round(fig.height * s)
    fig = fig.resize((fw, fh), Image.LANCZOS)
    fx, fy = (W - fw) // 2, round(FEET * H) - fh

    # feet width from the lowest 6% of the matte
    alpha = np.array(fig.split()[3])
    cols = np.where(alpha[int(fh * 0.94):].max(0) > 80)[0]
    if len(cols):
        l, r = cols.min(), cols.max()
    else:
        l, r = int(fw * 0.35), int(fw * 0.65)
    cx = fx + (l + r) / 2
    span = max(r - l, fw * 0.25)

    sh = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(sh)
    fy_feet = round(FEET * H)
    d.ellipse([cx - span * 0.95, fy_feet - H * 0.012, cx + span * 0.95, fy_feet + H * 0.016], fill=95)
    sh = sh.filter(ImageFilter.GaussianBlur(H * 0.012))
    contact = Image.new('L', (W, H), 0)
    ImageDraw.Draw(contact).ellipse([cx - span * 0.6, fy_feet - H * 0.004, cx + span * 0.6, fy_feet + H * 0.006], fill=120)
    contact = contact.filter(ImageFilter.GaussianBlur(H * 0.004))
    shadow = Image.fromarray(np.maximum(np.array(sh), np.array(contact)))
    dark = Image.new('RGB', (W, H), (70, 66, 62))
    bg = Image.composite(dark, bg, shadow)

    out = bg.convert('RGBA')
    out.alpha_composite(fig, (fx, fy))
    return out.convert('RGB')


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, n in LOOKS:
        stage(n).save(os.path.join(OUT, f'{name}.jpg'), quality=90, optimize=True, progressive=True)
        print(name)


if __name__ == '__main__':
    main()
