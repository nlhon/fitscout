#!/usr/bin/env python3
"""Build vyrn/index.html from template.html.

Discovers video files in this folder (sorted by filename), transcodes any the
browser cannot play inline (or that are larger than ~900px on the long side)
to H.264 .mp4 in ./media, and writes their paths into the page. With no
videos, the page falls back to 7 solid-fill models.

Usage:  python3 build.py
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MEDIA = os.path.join(HERE, "media")
EXTS = (".mp4", ".mov", ".webm", ".m4v")
PLAYABLE = {"h264", "vp8", "vp9", "av1"}
MAX_SIDE = 900


def probe(path):
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=codec_name,width,height,pix_fmt",
             "-of", "json", path],
            capture_output=True, text=True, check=True).stdout
        s = json.loads(out)["streams"][0]
        return s.get("codec_name"), int(s.get("width") or 0), int(s.get("height") or 0), s.get("pix_fmt")
    except Exception:
        return None, 0, 0, None


def transcode(src, dst):
    vf = (f"scale='if(gt(iw,ih),min({MAX_SIDE},iw),-2)':'if(gt(iw,ih),-2,min({MAX_SIDE},ih))',"
          "format=yuv420p")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", src, "-an", "-vf", vf,
         "-c:v", "libx264", "-preset", "medium", "-crf", "22",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", dst],
        check=True)


def main():
    names = sorted(f for f in os.listdir(HERE)
                   if f.lower().endswith(EXTS) and os.path.isfile(os.path.join(HERE, f)))
    videos = []
    for name in names:
        src = os.path.join(HERE, name)
        codec, w, h, pix = probe(src)
        ext = os.path.splitext(name)[1].lower()
        ok = (codec in PLAYABLE and max(w, h) <= MAX_SIDE * 1.1
              and (codec != "h264" or (ext in (".mp4", ".m4v") and pix == "yuv420p"))
              and not (ext == ".webm" and codec == "h264"))
        if ok:
            videos.append(name)
            print(f"  use        {name} ({codec} {w}x{h})")
            continue
        os.makedirs(MEDIA, exist_ok=True)
        out_name = os.path.splitext(name)[0] + ".mp4"
        dst = os.path.join(MEDIA, out_name)
        if not (os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)):
            print(f"  transcode  {name} ({codec} {w}x{h}) -> media/{out_name}")
            try:
                transcode(src, dst)
            except subprocess.CalledProcessError as e:
                print(f"  ! could not transcode {name}: {e}; it will show the fallback fill", file=sys.stderr)
                videos.append(name)  # the page swaps in the fill if it fails to load
                continue
        else:
            print(f"  cached     media/{out_name}")
        videos.append("media/" + out_name)

    tpl = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    marker = "/*__VIDEOS__*/[]"
    assert marker in tpl, "template marker missing"
    html = tpl.replace(marker, json.dumps(videos))
    open(os.path.join(HERE, "index.html"), "w", encoding="utf-8").write(html)
    print(f"wrote index.html with {len(videos) or 7} models"
          + ("" if videos else " (no videos found: #EDE6E2 fallback fills)"))


if __name__ == "__main__":
    main()
