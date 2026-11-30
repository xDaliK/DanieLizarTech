"""Re-export the raster images referenced by _content/ as WebP into assets/img/.

- Originals in resources/ are never modified.
- Output carries no metadata: no EXIF, XMP or text chunks are written.
- Each image is scaled down (never up) to a maximum width chosen by its use.
- assets/img/manifest.json records the intrinsic size, so the build can set width/height.

Requires Pillow (pip install Pillow). Run from the repository root:
    python tools/optimize_images.py
    python tools/optimize_images.py --apps   (only the painted app icons)
Then run: node tools/build.mjs
"""
import json
import re
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "_content"
OUT = ROOT / "assets" / "img"
QUALITY = 82

# Maximum output width by use (CSS pixels x2 for dense screens).
def max_width(name: str) -> int:
    n = name.lower()
    if n.startswith("formspree"):
        return 640  # a wordmark, not a square icon
    if re.search(r"icon|excel|contasol|sqlserver|kpi", n):
        return 192
    if "curriculum" in n:
        return 1240
    if n.startswith("fotocv"):
        return 720
    return 1200


def referenced() -> list[str]:
    found = set()
    for f in CONTENT.rglob("*"):
        if f.suffix in {".json", ".html"}:
            for m in re.finditer(r"resources/([\w\-. ]+\.(?:png|jpe?g|JPG|PNG))", f.read_text(encoding="utf-8")):
                found.add(m.group(1))
    return sorted(found)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for name in referenced():
        src = ROOT / "resources" / name
        if not src.exists():
            print("missing", name)
            continue
        dst = OUT / (Path(name).stem + ".webp")
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)  # apply orientation, then drop EXIF
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA" if "A" in im.getbands() or im.mode == "P" else "RGB")
            limit = max_width(name)
            if im.width > limit:
                im = im.resize((limit, round(im.height * limit / im.width)), Image.LANCZOS)
            im.save(dst, "WEBP", quality=QUALITY, method=6)  # no exif=, no xmp=, no icc_profile=
            manifest[f"resources/{name}"] = {"src": f"assets/img/{dst.name}", "w": im.width, "h": im.height}
        print(f"{name}: {src.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB")
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    export_app_icons()


# The owner's hand-painted app icons (resources/<app>.png, 1024 px). They are not referenced
# from _content/, so they are listed here. Shown at up to 128 CSS px: exported at 256 px.
APP_ICONS = ["learning", "projects", "experience", "resume", "aboutme", "contact"]


def export_app_icons() -> None:
    path = OUT / "manifest.json"
    manifest = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    for name in APP_ICONS:
        src = ROOT / "resources" / f"{name}.png"
        dst = OUT / f"app-{name}.webp"
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im).convert("RGBA")
            im = im.resize((256, round(im.height * 256 / im.width)), Image.LANCZOS)
            im.save(dst, "WEBP", quality=88, method=6)  # no exif=, no xmp=, no icc_profile=
            manifest[f"resources/{name}.png"] = {"src": f"assets/img/{dst.name}", "w": im.width, "h": im.height}
        print(f"{name}.png: {src.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB")
    path.write_text(json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def export_formspree_logo() -> None:
    """Contact logo without its empty margin, plus a dark-theme twin whose near-black wordmark is
    recoloured light (the teal mark is untouched), so no white plate is needed behind it."""
    path = OUT / "manifest.json"
    manifest = json.loads(path.read_text(encoding="utf-8"))
    with Image.open(ROOT / "resources" / "formspree_icon.png") as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
        x0, y0, x1, y1 = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        pad = 8
        im = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
        if im.width > 640:
            im = im.resize((640, round(im.height * 640 / im.width)), Image.LANCZOS)
        dark = im.copy()
        px = dark.load()
        for y in range(dark.height):
            for x in range(dark.width):
                r, g, b, a = px[x, y]
                if a and max(r, g, b) < 120 and max(r, g, b) - min(r, g, b) < 40:
                    px[x, y] = (234, 246, 250, a)
        for name, img in (("formspree-logo", im), ("formspree-logo-dark", dark)):
            img.save(OUT / f"{name}.webp", "WEBP", quality=90, method=6)  # no metadata written
            manifest[name] = {"src": f"assets/img/{name}.webp", "w": img.width, "h": img.height}
            print(f"{name}.webp: {img.width}x{img.height}")
    path.write_text(json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    import sys
    if "--apps" in sys.argv:
        export_app_icons(); export_formspree_logo()
    else:
        main(); export_formspree_logo()
