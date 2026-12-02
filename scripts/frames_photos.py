#!/usr/bin/env python3
"""
"Frames of you" builder
=======================

Picks the best N unique photos (default 22, one per year) from a folder and
all its sub-folders, and makes them the website's main photos: the photo wall
("22 frames of you"), the five favourites and the memories.

    python scripts/frames_photos.py "/path/to/folder"              # preview
    python scripts/frames_photos.py "/path/to/folder" --apply      # do it
    npm run dev                                                    # see it

Run it from the project folder (the one with package.json).

How it chooses
--------------
1. Finds every photo (JPG, PNG, WebP, HEIC, TIFF, BMP), skipping hidden
   folders and tiny images.
2. Removes exact copies and near-duplicates (resized, re-saved, WhatsApp
   copies), keeping the best-quality version. Same method as the train script.
3. Sorts them by the date they were taken and splits the timeline into N equal
   stretches, then takes the best photo from each stretch, so the selection
   covers your whole time together instead of 22 shots from one evening.
   "Best" = a visible face, sharp (not blurry), high resolution.
4. Finds the face in each chosen photo and records where it is, so wherever
   the website crops a photo (favourites, grid thumbnails) the face stays in
   frame.

What it writes
--------------
  photos/01.jpg … photos/22.jpg   the chosen photos, upright, max 2400 px
  photos/focus.json               where the face is in each photo
The previous contents of photos/ are moved to .cache/photos-backup-<time>/,
never deleted.

Options
-------
  --count 22      how many photos to choose
  --apply         actually write (without it, only a preview is printed)
  --threshold 6   near-duplicate sensitivity (same as the train script)
  --preview       also save frames-preview.jpg showing the chosen photos

Needs the same packages as the train script:
  pip install pillow imagehash "opencv-python<5" numpy pillow-heif
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    import cv2
    import imagehash
    import numpy as np
    from PIL import Image
    from train_photos import EXTS, FaceFinder, Photo, busiest_square, load, sha1_of, taken_date
except ImportError as e:
    sys.exit(f"Missing package ({e.name}). Run:\n  pip install pillow imagehash 'opencv-python<5' numpy pillow-heif\n"
             "and keep this script next to train_photos.py in the scripts/ folder.")

MAX_SIDE = 2400
IMAGE_EXTS_IN_PROJECT = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".tif", ".tiff", ".heic", ".heif"}


def sharpness(img: Image.Image) -> float:
    """Variance of the Laplacian: higher = sharper."""
    small = img.copy()
    small.thumbnail((640, 640))
    gray = cv2.cvtColor(np.asarray(small), cv2.COLOR_RGB2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def main() -> None:
    ap = argparse.ArgumentParser(description="Choose the best unique photos for 'frames of you'.")
    ap.add_argument("folder", type=Path)
    ap.add_argument("--project", type=Path, default=Path.cwd())
    ap.add_argument("--count", type=int, default=22)
    ap.add_argument("--threshold", type=int, default=6)
    ap.add_argument("--min-side", type=int, default=600)
    ap.add_argument("--apply", action="store_true", help="write the photos (default: preview only)")
    ap.add_argument("--preview", action="store_true", help="save frames-preview.jpg")
    args = ap.parse_args()

    src = args.folder.expanduser().resolve()
    project = args.project.resolve()
    if not src.is_dir():
        sys.exit(f"Folder not found: {src}")
    if not (project / "package.json").exists():
        sys.exit("Run this from the website folder (the one with package.json), or pass --project.")
    dest = project / "photos"

    # 1. find + read
    files = sorted(
        p for p in src.rglob("*")
        if p.is_file() and p.suffix.lower() in EXTS and not any(x.startswith(".") for x in p.relative_to(src).parts)
    )
    print(f"Scanning {src}\n  {len(files)} image files found")
    photos: list[Photo] = []
    for i, p in enumerate(files, 1):
        try:
            img = load(p)
        except Exception:
            continue
        if min(img.size) < args.min_side:
            continue
        photos.append(Photo(path=p, sha1=sha1_of(p), width=img.width, height=img.height, size=p.stat().st_size,
                            taken=taken_date(p), phash=imagehash.phash(img), dhash=imagehash.dhash(img)))
        if i % 25 == 0:
            print(f"  read {i}/{len(files)}")

    # 2. de-duplicate (exact, then near), best copy first
    by_sha: dict[str, Photo] = {}
    for ph in photos:
        by_sha.setdefault(ph.sha1, ph)
    unique: list[Photo] = []
    for ph in sorted(by_sha.values(), key=lambda q: (-q.pixels, -q.size)):
        if not any((u.phash - ph.phash) <= args.threshold and (u.dhash - ph.dhash) <= args.threshold + 4 for u in unique):
            unique.append(ph)
    unique.sort(key=lambda q: (q.taken, str(q.path)))
    print(f"  {len(photos) - len(unique)} duplicates removed → {len(unique)} unique photos")
    if not unique:
        sys.exit("No usable photos found.")

    # 3. score + pick the best from each stretch of time
    finder = FaceFinder(project / ".cache")
    count = min(args.count, len(unique))
    scored = []
    print("  looking for faces and sharpness…")
    for ph in unique:
        img = load(ph.path)
        faces, precise = finder.find(np.asarray(img))
        scored.append({"ph": ph, "faces": faces, "precise": precise, "sharp": sharpness(img)})
    max_sharp = max(s["sharp"] for s in scored) or 1
    max_px = max(s["ph"].pixels for s in scored) or 1
    for s in scored:
        s["score"] = (1.0 if s["faces"] else 0) + 0.6 * (s["sharp"] / max_sharp) + 0.3 * (s["ph"].pixels / max_px)

    chosen = []
    for k in range(count):
        lo = math.floor(k * len(scored) / count)
        hi = max(lo + 1, math.floor((k + 1) * len(scored) / count))
        chosen.append(max(scored[lo:hi], key=lambda s: s["score"]))

    for i, s in enumerate(chosen, 1):
        tag = "face " if s["faces"] else "scene"
        print(f"  {i:02d}  {s['ph'].taken:%Y-%m-%d}  {tag}  {s['ph'].path.relative_to(src)}")
    print(f"\n{count} photos chosen from {len(unique)} unique ones "
          f"({sum(bool(s['faces']) for s in chosen)} with a visible face).")

    if not args.apply:
        print("Preview only. Run again with --apply to put them on the website.")
        return

    # 4. back up the current photos/, then write the new set
    dest.mkdir(exist_ok=True)
    old = [p for p in dest.iterdir() if p.is_file() and (p.suffix.lower() in IMAGE_EXTS_IN_PROJECT or p.name == "focus.json")]
    if old:
        backup = project / ".cache" / f"photos-backup-{datetime.now():%Y%m%d-%H%M%S}"
        backup.mkdir(parents=True)
        for p in old:
            shutil.move(str(p), backup / p.name)
        print(f"  previous {len(old)} files moved to {backup.relative_to(project)}")

    width = max(2, len(str(count)))
    focus = {}
    tiles = []
    for i, s in enumerate(chosen, 1):
        img = load(s["ph"].path)
        w, h = img.size
        if s["faces"]:
            x0 = min(f[0] for f in s["faces"]); x1 = max(f[0] + f[2] for f in s["faces"])
            y0 = min(f[1] for f in s["faces"]); y1 = max(f[1] + f[3] for f in s["faces"])
            fx, fy = (x0 + x1) / 2 / w, (y0 + y1) / 2 / h
        else:
            side = min(w, h)
            bx, by = busiest_square(np.asarray(img), side)
            fx, fy = (bx + side / 2) / w, (by + side / 2) / h
        img.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        name = f"{i:0{width}d}.jpg"
        img.save(dest / name, "JPEG", quality=92, optimize=True)
        focus[name] = [round(fx, 3), round(fy, 3)]
        if args.preview:
            t = img.copy(); t.thumbnail((240, 240)); tiles.append(t)

    (dest / "focus.json").write_text(json.dumps(focus, indent=2) + "\n", encoding="utf-8")

    if args.preview and tiles:
        cols = 11
        sheet = Image.new("RGB", (cols * 244, math.ceil(len(tiles) / cols) * 244), (250, 249, 245))
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * 244 + (244 - t.width) // 2, (i // cols) * 244 + (244 - t.height) // 2))
        sheet.save(project / "frames-preview.jpg", quality=85)
        print("  preview → frames-preview.jpg")

    print(f"\nDone: photos/01.jpg … photos/{count:0{width}d}.jpg written.")
    print("Run `npm run dev` (it prepares them automatically) and check the photo wall and favourites.")
    print("Tip: the favourites in content/kira.ts pick photos by these numbers (photo: 1 … photo: "
          f"{count}).")


if __name__ == "__main__":
    main()