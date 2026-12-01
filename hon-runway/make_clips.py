"""Turn SS27 runway cut-out frames into short looping walk clips on white.

Clip framing follows the vyrn. spec mapping (video height = 109.29% of the
model box, shifted up 4%), so the head sits ~4% from the top of the frame and
the feet ~95.5% down, landing on the runway line.
"""
import os
import shutil
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SCR = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
W, H = 332, 900  # = visible model-frame width at 900px video height (1200 / (2980*1.0929))
TOP, FEET = 0.040, 0.955
HOLD, FADE, FPS = 11, 2, 24

LOOKS = [
    ("01_contrast", [9549, 9552, 9556, 9550]),
    ("02_lightning", [9541, 9543, 9544]),
    ("03_printed_gown", [9539, 9540]),
    ("04_eclipse", [9577, 9580, 9581, 9578]),
    ("05_fur_set", [9519, 9522, 9521, 9520]),
    ("06_phoenix_white", [9691, 9687, 9692]),
    ("07_openwork", [9588, 9591, 9595, 9594]),
    ("08_halter_gown", [9700, 9698, 9699, 9701]),
    ("09_tornado", [9606, 9605, 9607]),
    ("10_red_coat", [9714, 9713, 9712, 9711]),
    ("11_igloo_vest", [9570, 9565, 9566]),
    ("12_phoenix_black", [9673, 9680, 9679]),
]


def clean(n):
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
    arr[..., 3] = a.astype(np.uint8)
    im = Image.fromarray(arr)
    return im.crop(im.split()[3].getbbox())


def frame(fig):
    target_h = (FEET - TOP) * H
    s = target_h / fig.height
    if fig.width * s > W * 0.96:
        s = W * 0.96 / fig.width
    fw, fh = max(1, round(fig.width * s)), max(1, round(fig.height * s))
    fig = fig.resize((fw, fh), Image.LANCZOS)
    canvas = Image.new('RGBA', (W, H), (255, 255, 255, 255))
    canvas.alpha_composite(fig, ((W - fw) // 2, round(FEET * H) - fh))
    return canvas.convert('RGB')


def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = os.path.join(SCR, 'clipframes')
    for name, nums in LOOKS:
        shutil.rmtree(tmp, ignore_errors=True)
        os.makedirs(tmp)
        stills = [frame(clean(n)) for n in nums]
        k = 0
        for i, im in enumerate(stills):
            nxt = stills[(i + 1) % len(stills)]
            for _ in range(HOLD):
                im.save(os.path.join(tmp, f'{k:04d}.png')); k += 1
            for t in range(1, FADE + 1):
                Image.blend(im, nxt, t / (FADE + 1)).save(os.path.join(tmp, f'{k:04d}.png')); k += 1
        dst = os.path.join(OUT, name + '.mp4')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(FPS), '-i', os.path.join(tmp, '%04d.png'),
                        '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst],
                       check=True)
        print(name, k, 'frames', os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    main()
