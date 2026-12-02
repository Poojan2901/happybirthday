#!/usr/bin/env python3
"""
Rename every photo in a folder to 01.jpg, 02.jpg, 03.jpg … in place.

    python rename_photos.py "/path/to/folder"            # preview only
    python rename_photos.py "/path/to/folder" --apply    # actually rename
    python rename_photos.py "/path/to/folder" --undo     # put the old names back

Order: by the date each photo was taken (EXIF), oldest first. Photos without
that date use the file's modified time. Use --by name to keep the current
alphabetical order instead.

Safe by design:
  • Without --apply it only prints what it would do.
  • Renames in two steps (to temporary names first), so 05.jpg can never
    overwrite another file that's already called 05.jpg.
  • Saves rename-log.csv in the folder so --undo can restore the old names.
  • Only touches image files directly in that folder (not sub-folders),
    skips hidden files.

Needs Pillow for reading dates:  pip install pillow   (pillow-heif for HEIC dates)
"""
from __future__ import annotations

import argparse
import csv
import sys
import uuid
from datetime import datetime
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Missing Pillow. Run:  pip install pillow")

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".tif", ".tiff", ".bmp", ".gif", ".avif"}
LOG_NAME = "rename-log.csv"


def taken(path: Path) -> datetime:
    try:
        exif = Image.open(path).getexif()
        raw = exif.get_ifd(0x8769).get(36867) or exif.get(306)  # DateTimeOriginal / DateTime
        if raw:
            return datetime.strptime(str(raw).strip()[:19], "%Y:%m:%d %H:%M:%S")
    except Exception:
        pass
    return datetime.fromtimestamp(path.stat().st_mtime)


def two_step_rename(folder: Path, pairs: list[tuple[str, str]]) -> None:
    """Rename old→new without collisions: old → temp → new."""
    temps = []
    for old, new in pairs:
        tmp = f".tmp-{uuid.uuid4().hex}{Path(old).suffix}"
        (folder / old).rename(folder / tmp)
        temps.append((tmp, new))
    for tmp, new in temps:
        (folder / tmp).rename(folder / new)


def undo(folder: Path) -> None:
    log = folder / LOG_NAME
    if not log.exists():
        sys.exit(f"No {LOG_NAME} in {folder}, nothing to undo.")
    with open(log, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    pairs = [(r["new"], r["old"]) for r in rows if (folder / r["new"]).exists()]
    two_step_rename(folder, pairs)
    log.unlink()
    print(f"Restored {len(pairs)} original names.")


def main() -> None:
    ap = argparse.ArgumentParser(description="Rename photos in a folder to 01, 02, 03 …")
    ap.add_argument("folder", type=Path)
    ap.add_argument("--apply", action="store_true", help="actually rename (default is preview only)")
    ap.add_argument("--by", choices=["date", "name"], default="date", help="order by date taken (default) or current name")
    ap.add_argument("--start", type=int, default=1, help="first number (default 1)")
    ap.add_argument("--undo", action="store_true", help="restore the names from rename-log.csv")
    args = ap.parse_args()

    folder = args.folder.expanduser().resolve()
    if not folder.is_dir():
        sys.exit(f"Folder not found: {folder}")
    if args.undo:
        return undo(folder)
    if (folder / LOG_NAME).exists() and args.apply:
        sys.exit(f"{LOG_NAME} already exists from an earlier rename. Run --undo first, or delete the log.")

    files = [p for p in folder.iterdir()
             if p.is_file() and not p.name.startswith(".") and p.suffix.lower() in IMAGE_EXTS]
    if not files:
        sys.exit("No photos found in that folder.")

    if args.by == "date":
        files.sort(key=lambda p: (taken(p), p.name.lower()))
    else:
        files.sort(key=lambda p: p.name.lower())

    width = max(2, len(str(args.start + len(files) - 1)))
    pairs = []
    for i, p in enumerate(files, args.start):
        ext = p.suffix.lower().replace(".jpeg", ".jpg")
        pairs.append((p.name, f"{i:0{width}d}{ext}"))

    for old, new in pairs:
        print(f"  {old:<45} → {new}" if old != new else f"  {old:<45}   (unchanged)")
    heic = sum(1 for _, n in pairs if n.endswith((".heic", ".heif")))
    print(f"\n{len(pairs)} photos, ordered by {'date taken' if args.by == 'date' else 'name'}.")
    if heic:
        print(f"Note: {heic} HEIC file(s). The website's photo script needs JPG/PNG/WebP — export those as JPG.")

    if not args.apply:
        print("Preview only. Run again with --apply to rename.")
        return

    two_step_rename(folder, [(o, n) for o, n in pairs if o != n])
    with open(folder / LOG_NAME, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["old", "new"])
        w.writeheader()
        w.writerows({"old": o, "new": n} for o, n in pairs)
    print(f"Renamed. Old names saved in {LOG_NAME} (use --undo to restore).")


if __name__ == "__main__":
    main()