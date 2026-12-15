"""Curate, grade and export the private photo album.

    venv/bin/python scripts/kanchi/photos.py

Reads originals from private/kanchi/originals (never modified) and writes
web assets to private/kanchi/assets/photos plus a manifest the app imports.
Everything under private/ is git-ignored; the seal step encrypts the output.

Every export is re-encoded from pixels only, so no EXIF/GPS/device metadata
survives. Grading is global tone/colour only (see grade.py) — faces, skin
texture and expressions are never retouched.
"""
import base64
import io
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from grade import booth, demagenta, grade, load, tame_violet  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(ROOT, "private/kanchi/originals")
OUT = os.path.join(ROOT, "private/kanchi/assets/photos")
MANIFEST = os.path.join(ROOT, "private/kanchi/assets/photos.json")
IMAGINED = os.path.join(ROOT, "private/kanchi/assets/imagined")
WIDTHS = (480, 960, 1600)

FILM = dict(warmth=0.03, fade=0.035, contrast=0.1, sat=0.97)
SOFT = dict(warmth=0.035, fade=0.05, contrast=0.08, sat=0.95)
NIGHT = "night"  # tame_violet + warm lift
BOOTH = "booth"  # warm monochrome strip

# The curated list (which originals, crops, grades and alt text) is personal, so
# it lives in private/kanchi/photo-list.json, never in this public repository.
LIST = os.path.join(ROOT, "private/kanchi/photo-list.json")
PRESETS = {"FILM": FILM, "SOFT": SOFT, "NIGHT": NIGHT, "BOOTH": BOOTH}


def load_list():
    with open(LIST) as f:
        data = json.load(f)
    photos = [(pid, src, tuple(box) if box else None, PRESETS[pr] if isinstance(pr, str) else pr, subject, kind, alt)
              for pid, src, box, pr, subject, kind, alt in data["photos"]]
    return photos, data.get("notUsed", {})


def render(src_img, box, preset):
    im = src_img.crop(box) if box else src_img
    if preset == NIGHT:
        return grade(demagenta(tame_violet(im, 0.8, 0.08), 1.0), warmth=0.06, exposure=0.16, fade=0.04)
    if preset == BOOTH:
        return booth(grade(im, exposure=0.25))
    return grade(im, **preset)


def lqip(im):
    t = im.copy()
    t.thumbnail((20, 20))
    buf = io.BytesIO()
    t.save(buf, "WEBP", quality=40)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def main():
    PHOTOS, NOT_USED = load_list()
    os.makedirs(OUT, exist_ok=True)
    cache, manifest = {}, {}
    # Imagined pictures you choose to add (see docs/ai-couple-images.md) are
    # picked up from assets/imagined/ and always labelled as imagined.
    imagined = []
    if os.path.isdir(IMAGINED):
        for f in sorted(os.listdir(IMAGINED)):
            stem, ext = os.path.splitext(f)
            if ext.lower() in (".png", ".jpg", ".jpeg", ".webp", ".heic"):
                imagined.append((f"imagined-{stem.lower()}", f"../assets/imagined/{f}", None, SOFT, "both",
                                 "imagined (AI-generated, not a real photo)", f"An imagined picture: {stem.replace('-', ' ')}"))
    for pid, src, box, preset, subject, kind, alt in PHOTOS + imagined:
        if src not in cache:
            cache[src] = load(os.path.join(SRC, src))
        im = render(cache[src], box, preset)
        widths = sorted({min(w, im.width) for w in WIDTHS})
        files = {}
        for w in widths:
            h = round(im.height * w / im.width)
            out = im.resize((w, h), resample=3) if w != im.width else im
            name = f"{pid}-{w}.webp"
            # pixels only: no exif=, no icc_profile= → no metadata in output
            out.save(os.path.join(OUT, name), "WEBP", quality=80, method=6)
            files[w] = name
        manifest[pid] = {
            "w": im.width, "h": im.height, "files": files, "lqip": lqip(im),
            "alt": alt, "subject": subject, "kind": kind, "source": src,
        }
        print(f"{pid:18} {im.width}x{im.height}  {kind}")
    with open(MANIFEST, "w") as f:
        json.dump({"photos": manifest, "notUsed": NOT_USED}, f, indent=1)
    print("manifest:", MANIFEST)


if __name__ == "__main__":
    main()
