#!/usr/bin/env python3
"""
Photo train builder
===================

Takes every photo in a folder (and all its sub-folders), throws away
duplicates and near-duplicates, crops each one square with the face
centred, and writes them into the website so the photo train uses them.

    python scripts/train_photos.py "/path/to/your/folder"

Run it from the project root (the folder that has package.json).
Re-run it any time you add photos; it rebuilds the train from scratch.

What it does
------------
1. Finds photos recursively: JPG, PNG, WebP, HEIC/HEIF (iPhone), TIFF, BMP.
2. Removes duplicates:
   - exact copies (same bytes), and
   - near-duplicates (same picture resized, re-saved, sent over WhatsApp,
     slightly edited) using perceptual hashes. The best-quality copy is kept.
3. Fixes phone rotation (EXIF), sorts by the date the photo was taken.
4. Finds faces (OpenCV YuNet, falling back to Haar cascades) and makes a
   square crop with the face(s) a little above centre, zooming in when the
   face is small. No face (back of the head, scenery)? It picks the most
   detailed area instead.
5. Writes
     public/photos/train/thumb/001.webp   square crop for the carriage
     public/photos/train/full/001.webp    whole photo for the full-screen view
     content/train.generated.json         list the website reads

Install once:
    pip install pillow imagehash "opencv-python<5" numpy pillow-heif

Options:
    --max 120            keep at most N photos (picked evenly across time)
    --threshold 6        how similar counts as a duplicate (0 = only identical,
                         higher = stricter de-duplication). Default 6.
    --min-side 400       skip images smaller than this (icons, thumbnails)
    --preview            also save train-preview.jpg showing every crop
    --dry-run            report what would happen, write nothing
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import shutil
import sys
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

try:
    import cv2
    import imagehash
    import numpy as np
    from PIL import Image, ImageOps
except ImportError as e:  # pragma: no cover
    sys.exit(f"Missing package ({e.name}). Run:\n  pip install pillow imagehash 'opencv-python<5' numpy pillow-heif")

try:  # iPhone HEIC support (optional)
    from pillow_heif import register_heif_opener

    register_heif_opener()
    HEIC = True
except ImportError:
    HEIC = False

Image.MAX_IMAGE_PIXELS = 200_000_000

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".bmp"} | ({".heic", ".heif"} if HEIC else set())
THUMB = 360          # carriage crop (px, square)
FULL = 1600          # full-screen view (px, longest side)
YUNET_URL = (
    "https://github.com/opencv/opencv_zoo/raw/main/models/"
    "face_detection_yunet/face_detection_yunet_2023mar.onnx"
)


# ─────────────────────────────── helpers ───────────────────────────────
@dataclass
class Photo:
    path: Path
    sha1: str
    width: int
    height: int
    size: int
    taken: datetime
    phash: imagehash.ImageHash
    dhash: imagehash.ImageHash
    faces: int = 0
    dupes: list[Path] = field(default_factory=list)

    @property
    def pixels(self) -> int:
        return self.width * self.height


def load(path: Path) -> Image.Image:
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)  # respect phone rotation
    return img.convert("RGB")


def taken_date(path: Path) -> datetime:
    """EXIF 'date taken' if present, otherwise the file's modified time."""
    try:
        exif = Image.open(path).getexif()
        raw = exif.get_ifd(0x8769).get(36867) or exif.get(306)  # DateTimeOriginal / DateTime
        if raw:
            return datetime.strptime(str(raw).strip()[:19], "%Y:%m:%d %H:%M:%S")
    except Exception:
        pass
    return datetime.fromtimestamp(path.stat().st_mtime)


def sha1_of(path: Path) -> str:
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# ─────────────────────────────── faces ───────────────────────────────
class FaceFinder:
    def __init__(self, cache_dir: Path):
        self.yunet = None
        model = cache_dir / "face_detection_yunet_2023mar.onnx"
        if hasattr(cv2, "FaceDetectorYN"):
            try:
                if not model.exists() or model.stat().st_size < 100_000:
                    cache_dir.mkdir(parents=True, exist_ok=True)
                    print("  downloading face model (one time, ~230 KB)…")
                    urllib.request.urlretrieve(YUNET_URL, model)
                    if model.stat().st_size < 100_000:  # got an error page, not the model
                        model.unlink()
                        raise RuntimeError("download incomplete")
                self.yunet = cv2.FaceDetectorYN.create(str(model), "", (320, 320), 0.7, 0.3, 5000)
            except Exception as e:
                self.yunet = None
                print(f"  ! better face model unavailable ({e}); using OpenCV's built-in detector")
        self.cascades = []
        base = getattr(getattr(cv2, "data", None), "haarcascades", "")
        for name in ("haarcascade_frontalface_default.xml", "haarcascade_profileface.xml"):
            c = cv2.CascadeClassifier(base + name) if base else None
            if c is not None and not c.empty():
                self.cascades.append(c)
        if self.yunet is None and not self.cascades:
            print('  ! no face detector available — crops will use the most detailed area. Try: pip install "opencv-python<5"')

    def find(self, rgb: np.ndarray) -> tuple[list[tuple[float, float, float, float]], bool]:
        """Faces as (x, y, w, h) in the image's pixels, and whether the detector is the precise one."""
        h, w = rgb.shape[:2]
        scale = min(1.0, 1024 / max(w, h))
        small = cv2.resize(rgb, (round(w * scale), round(h * scale))) if scale < 1 else rgb
        bgr = cv2.cvtColor(small, cv2.COLOR_RGB2BGR)
        boxes: list[tuple[float, float, float, float]] = []

        if self.yunet is not None:
            try:
                self.yunet.setInputSize((bgr.shape[1], bgr.shape[0]))
                _, found = self.yunet.detect(bgr)
                if found is not None:
                    boxes = [tuple(map(float, f[:4])) for f in found if f[14] >= 0.7]
            except cv2.error:
                pass

        precise = bool(boxes)
        if not boxes and self.cascades:
            gray = cv2.equalizeHist(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY))
            min_side = max(24, int(min(gray.shape) * 0.06))
            for cascade in self.cascades:
                found = cascade.detectMultiScale(gray, 1.1, 9, minSize=(min_side, min_side))
                boxes = [tuple(map(float, b)) for b in found]
                if boxes:
                    break

        return [(x / scale, y / scale, bw / scale, bh / scale) for x, y, bw, bh in boxes], precise


def busiest_square(rgb: np.ndarray, side: int) -> tuple[int, int]:
    """No face: place the square over the most detailed area (slight bias upward)."""
    h, w = rgb.shape[:2]
    k = 256 / max(w, h)
    small = cv2.resize(rgb, (max(1, round(w * k)), max(1, round(h * k))))
    gray = cv2.cvtColor(small, cv2.COLOR_RGB2GRAY).astype(np.float32)
    mag = cv2.GaussianBlur(np.hypot(cv2.Sobel(gray, cv2.CV_32F, 1, 0), cv2.Sobel(gray, cv2.CV_32F, 0, 1)), (0, 0), 6)
    s = max(1, round(side * k))
    best, best_xy = -1.0, ((w - side) // 2, (h - side) // 2)
    steps = 24
    for i in range(steps + 1):
        x = round((small.shape[1] - s) * i / steps) if small.shape[1] > s else 0
        for j in range(steps + 1):
            y = round((small.shape[0] - s) * j / steps) if small.shape[0] > s else 0
            score = float(mag[y:y + s, x:x + s].sum()) * (1.08 - 0.16 * (y / max(1, small.shape[0])))
            if score > best:
                best, best_xy = score, (round(x / k), round(y / k))
            if small.shape[0] <= s:
                break
        if small.shape[1] <= s:
            break
    return best_xy


def face_crop(rgb: np.ndarray, faces, precise: bool) -> tuple[int, int, int]:
    """Square (x, y, side) with faces centred horizontally and a little above centre.
    Only the precise detector is trusted to zoom in; the fallback one just re-centres."""
    h, w = rgb.shape[:2]
    full = min(w, h)
    if faces:
        x0 = min(f[0] for f in faces); y0 = min(f[1] for f in faces)
        x1 = max(f[0] + f[2] for f in faces); y1 = max(f[1] + f[3] for f in faces)
        fw, fh = x1 - x0, y1 - y0
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        # zoom so the face(s) fill a pleasant share of the carriage, never beyond the photo
        side = int(min(full, max(full * 0.6, max(fw, fh) * 3.2))) if precise else full
        x = int(round(cx - side / 2))
        y = int(round(cy - side * 0.42))  # eyes slightly above centre
    else:
        side = full
        x, y = busiest_square(rgb, side)
    x = max(0, min(w - side, x))
    y = max(0, min(h - side, y))
    return x, y, side


# ─────────────────────────────── main ───────────────────────────────
def main() -> None:
    ap = argparse.ArgumentParser(description="Build the photo train from a folder of photos.")
    ap.add_argument("folder", type=Path, help="folder to scan (sub-folders included)")
    ap.add_argument("--project", type=Path, default=Path.cwd(), help="website project root (default: current folder)")
    ap.add_argument("--max", type=int, default=0, help="keep at most N photos, evenly across time (0 = all)")
    ap.add_argument("--threshold", type=int, default=6, help="near-duplicate sensitivity (default 6)")
    ap.add_argument("--min-side", type=int, default=400, help="skip images smaller than this many pixels")
    ap.add_argument("--preview", action="store_true", help="save train-preview.jpg with every crop")
    ap.add_argument("--dry-run", action="store_true", help="report only, write nothing")
    args = ap.parse_args()

    src: Path = args.folder.expanduser().resolve()
    project: Path = args.project.resolve()
    if not src.is_dir():
        sys.exit(f"Folder not found: {src}")
    if not (project / "package.json").exists():
        sys.exit("Run this from the website folder (the one with package.json), or pass --project.")

    out_thumb = project / "public" / "photos" / "train" / "thumb"
    out_full = project / "public" / "photos" / "train" / "full"
    manifest_path = project / "content" / "train.generated.json"

    # 1. find files
    files = sorted(
        p for p in src.rglob("*")
        if p.is_file() and p.suffix.lower() in EXTS and not any(part.startswith(".") for part in p.relative_to(src).parts)
    )
    heic_skipped = [p for p in src.rglob("*") if p.suffix.lower() in {".heic", ".heif"}] if not HEIC else []
    print(f"Scanning {src}\n  {len(files)} image files found")
    if heic_skipped:
        print(f"  ! {len(heic_skipped)} HEIC files skipped — run `pip install pillow-heif` to include them")

    # 2. read + hash
    photos: list[Photo] = []
    unreadable = small = 0
    for i, p in enumerate(files, 1):
        try:
            img = load(p)
        except Exception:
            unreadable += 1
            continue
        if min(img.size) < args.min_side:
            small += 1
            continue
        photos.append(Photo(
            path=p, sha1=sha1_of(p), width=img.width, height=img.height, size=p.stat().st_size,
            taken=taken_date(p), phash=imagehash.phash(img), dhash=imagehash.dhash(img),
        ))
        if i % 25 == 0:
            print(f"  read {i}/{len(files)}")

    # 3. de-duplicate (exact, then perceptual)
    by_sha: dict[str, Photo] = {}
    exact = 0
    for ph in photos:
        keep = by_sha.get(ph.sha1)
        if keep is None:
            by_sha[ph.sha1] = ph
        else:
            exact += 1
            keep.dupes.append(ph.path)

    unique: list[Photo] = []
    near = 0
    for ph in sorted(by_sha.values(), key=lambda q: (-q.pixels, -q.size)):
        match = next(
            (u for u in unique if (u.phash - ph.phash) <= args.threshold and (u.dhash - ph.dhash) <= args.threshold + 4),
            None,
        )
        if match is None:
            unique.append(ph)
        else:
            near += 1
            match.dupes.append(ph.path)  # unique is sorted best-first, so `match` is already the better copy

    unique.sort(key=lambda q: (q.taken, str(q.path)))
    if args.max and len(unique) > args.max:
        step = len(unique) / args.max
        unique = [unique[math.floor(i * step)] for i in range(args.max)]

    print(f"  {unreadable} unreadable, {small} too small, {exact} exact duplicates, {near} near-duplicates removed")
    print(f"  → {len(unique)} unique photos for the train")
    if not unique:
        sys.exit("Nothing to do.")
    if args.dry_run:
        for u in unique:
            extra = f"  (+{len(u.dupes)} duplicate{'s' if len(u.dupes) > 1 else ''})" if u.dupes else ""
            print(f"    {u.taken:%Y-%m-%d}  {u.path.relative_to(src)}{extra}")
        return

    # 4. crop + write
    for d in (out_thumb, out_full):
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)
    finder = FaceFinder(project / ".cache")

    manifest = []
    tiles = []
    with_face = 0
    for n, ph in enumerate(unique, 1):
        img = load(ph.path)
        rgb = np.asarray(img)
        faces, precise = finder.find(rgb)
        ph.faces = len(faces)
        with_face += bool(faces)
        x, y, side = face_crop(rgb, faces, precise)

        name = f"{n:03d}.webp"
        thumb = img.crop((x, y, x + side, y + side)).resize((THUMB, THUMB), Image.LANCZOS)
        thumb.save(out_thumb / name, "WEBP", quality=80, method=6)
        full = img.copy()
        full.thumbnail((FULL, FULL), Image.LANCZOS)
        full.save(out_full / name, "WEBP", quality=80, method=6)

        r, g, b = (int(v) for v in np.asarray(thumb.resize((1, 1))).reshape(3))
        manifest.append({
            "n": n,
            "thumb": f"/photos/train/thumb/{name}",
            "full": f"/photos/train/full/{name}",
            "w": full.width,
            "h": full.height,
            "color": f"#{r:02x}{g:02x}{b:02x}",
            "taken": ph.taken.strftime("%Y-%m-%d"),
            "faces": ph.faces,
            "source": str(ph.path.relative_to(src)),
        })
        if args.preview:
            tiles.append(thumb.resize((180, 180)))
        print(f"  [{n:03d}/{len(unique)}] {'face ' if faces else 'scene'}  {ph.path.relative_to(src)}")

    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if args.preview and tiles:
        cols = 10
        sheet = Image.new("RGB", (cols * 184, math.ceil(len(tiles) / cols) * 184), (250, 249, 245))
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * 184 + 2, (i // cols) * 184 + 2))
        sheet.save(project / "train-preview.jpg", quality=85)
        print("  preview → train-preview.jpg")

    print(f"\nDone: {len(unique)} photos on the train ({with_face} centred on a face, "
          f"{len(unique) - with_face} on the most detailed area).")
    print("Run `npm run dev` and scroll to the photo train.")


if __name__ == "__main__":
    main()