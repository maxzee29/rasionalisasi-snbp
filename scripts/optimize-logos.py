#!/usr/bin/env python3
"""Kompres logo PTN di assets/logos/ menjadi WebP (kualitas 80, maks. 256x256 px).

Pakai:  python scripts/optimize-logos.py            # konversi, file sumber dibiarkan
        python scripts/optimize-logos.py --delete   # konversi lalu hapus PNG/JPG sumber
Butuh:  pip install Pillow
File SVG dilewati (sudah vektor).
"""
import argparse
from pathlib import Path

from PIL import Image

LOGO_DIR = Path(__file__).resolve().parent.parent / "assets" / "logos"
SOURCES = {".png", ".jpg", ".jpeg"}
MAX_SIZE = (256, 256)
QUALITY = 80


def convert(path: Path) -> Path:
    target = path.with_suffix(".webp")
    with Image.open(path) as image:
        image = image.convert("RGBA")
        image.thumbnail(MAX_SIZE, Image.LANCZOS)  # hanya mengecilkan, rasio tetap
        image.save(target, "WEBP", quality=QUALITY, method=6)
    return target


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--delete", action="store_true", help="hapus file sumber setelah konversi")
    args = parser.parse_args()

    files = sorted(p for p in LOGO_DIR.iterdir() if p.suffix.lower() in SOURCES)
    if not files:
        print("Tidak ada PNG/JPG yang perlu dikonversi.")
        return
    before = after = 0
    for path in files:
        size = path.stat().st_size
        target = convert(path)
        before += size
        after += target.stat().st_size
        print(f"{path.name:<14} {size / 1024:8.1f} KB -> {target.name:<14} {target.stat().st_size / 1024:6.1f} KB")
        if args.delete:
            path.unlink()
    print(f"Total: {before / 1024:.1f} KB -> {after / 1024:.1f} KB")


if __name__ == "__main__":
    main()
