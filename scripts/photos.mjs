/**
 * Photo pipeline — turns whatever is in /photos into web-ready images.
 *
 *   1. Drop Kira's photos into /photos. A photo's number comes from its
 *      file name: 07.jpg is photo 7, 41.jpeg is photo 41. Files without a
 *      number in front (beach.jpg) get the next free number.
 *   2. Run `npm run photos` (it also runs automatically before dev and build).
 *
 * For every photo it writes
 *   public/photos/thumb/NN.webp   320px  — square, for the index grid
 *   public/photos/md/NN.webp      720px  — natural shape, for the photo wall
 *   public/photos/full/NN.webp   1600px  — the lightbox, the exhibition
 * and records size, dominant colour and face position in content/photos.generated.json
 * (used as a placeholder so nothing jumps while loading).
 *
 * Unchanged photos are skipped, so re-runs are fast. If /photos is missing
 * (e.g. on Vercel, where you don't upload originals) it keeps the existing output.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "photos");
const OUT = path.join(ROOT, "public", "photos");
const MANIFEST = path.join(ROOT, "content", "photos.generated.json");
const OK = /\.(jpe?g|png|webp|avif|tiff?)$/i;

if (!existsSync(SRC)) {
  console.log("photos: no /photos folder, keeping existing optimised images.");
  process.exit(0);
}

const files = (await readdir(SRC))
  .filter((f) => OK.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

const skipped = (await readdir(SRC)).filter((f) => /\.(heic|heif)$/i.test(f));
if (skipped.length) console.warn(`photos: skipped ${skipped.length} HEIC file(s) — export them as JPG first.`);
if (!files.length) { console.warn("photos: /photos is empty."); process.exit(0); }

await mkdir(path.join(OUT, "thumb"), { recursive: true });
await mkdir(path.join(OUT, "full"), { recursive: true });
await mkdir(path.join(OUT, "md"), { recursive: true });

// optional: where the face is in each photo (written by scripts/frames_photos.py)
let focus = {};
try { focus = JSON.parse(await readFile(path.join(SRC, "focus.json"), "utf8")); } catch {}

let previous = [];
try { previous = JSON.parse(await readFile(MANIFEST, "utf8")); } catch {}

// A file's photo number comes from its name: 41.jpeg → photo 41.
// Files without a number in front (beach.jpg) get the next free number.
const used = new Set();
const ids = files.map((f) => {
  const m = /^(\d+)/.exec(f);
  const n = m ? Number(m[1]) : NaN;
  if (Number.isFinite(n) && n > 0 && !used.has(n)) { used.add(n); return n; }
  return null;
});
let next = 1;
for (const [i, n] of ids.entries()) {
  if (n !== null) continue;
  while (used.has(next)) next++;
  ids[i] = next;
  used.add(next);
}

const manifest = [];
let made = 0;
for (const [i, file] of files.entries()) {
  const id = String(ids[i]).padStart(2, "0");
  const src = path.join(SRC, file);
  const st = await stat(src);
  const [fx, fy] = focus[file] ?? [0.5, 0.5];
  const key = `${file}:${st.size}:${Math.round(st.mtimeMs)}:${fx},${fy}`;
  const thumb = `/photos/thumb/${id}.webp`;
  const full = `/photos/full/${id}.webp`;
  const md = `/photos/md/${id}.webp`;
  const prev = previous.find((p) => p.id === id);

  if (prev?.key === key && existsSync(path.join(ROOT, "public", thumb)) && existsSync(path.join(ROOT, "public", full)) && existsSync(path.join(ROOT, "public", md)) && prev.md) {
    manifest.push(prev);
    continue;
  }

  const img = sharp(src).rotate(); // respect phone EXIF orientation
  const fullInfo = await img.clone()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(OUT, "full", `${id}.webp`));
  await img.clone()
    .resize({ width: 720, height: 1100, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76 })
    .toFile(path.join(OUT, "md", `${id}.webp`));
  // square thumbnail: centred on the face when we know where it is
  if (focus[file]) {
    const { data, info } = await img.clone().toBuffer({ resolveWithObject: true });
    const side = Math.min(info.width, info.height);
    const left = Math.round(Math.min(info.width - side, Math.max(0, fx * info.width - side / 2)));
    const top = Math.round(Math.min(info.height - side, Math.max(0, fy * info.height - side * 0.42)));
    await sharp(data).extract({ left, top, width: side, height: side })
      .resize(320, 320).webp({ quality: 72 }).toFile(path.join(OUT, "thumb", `${id}.webp`));
  } else {
    await img.clone()
      .resize({ width: 320, height: 320, fit: "cover", position: "attention" })
      .webp({ quality: 72 })
      .toFile(path.join(OUT, "thumb", `${id}.webp`));
  }
  const { dominant } = await sharp(src).rotate().resize(32).stats();
  const color = "#" + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("");

  manifest.push({ id, file, key, thumb, md, full, w: fullInfo.width, h: fullInfo.height, color, fx, fy });
  made++;
}

// remove outputs for photos that no longer exist (and anything copied there by hand)
for (const dir of ["thumb", "md", "full"]) {
  for (const f of await readdir(path.join(OUT, dir))) {
    if (!manifest.some((m) => `${m.id}.webp` === f)) await rm(path.join(OUT, dir, f));
  }
}

manifest.sort((a, b) => Number(a.id) - Number(b.id));
await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`photos: ${manifest.length} ready (${made} processed, ${manifest.length - made} unchanged).`);