# Kira — a universe made for you

A scroll-driven birthday film in eight chapters, built for Kira's 22nd birthday (3 December 2026).

Stack: Next.js 16 · React 19 · GSAP + ScrollTrigger · Lenis · Motion · self-hosted fonts (Source Serif 4, Hanken Grotesk, Caveat for the letter signature only).

Look: quiet and warm, in the spirit of Anthropic's visual style — ivory and pampas paper grounds, slate ink, a single clay accent, serif headings. All colours are tokens at the top of `app/globals.css`; the per-chapter backgrounds are in `components/system/ThemeDirector.tsx`.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000/?preview  (prepares photos first)
```

The site is **locked behind a countdown until 00:00 IST on 3 December**. To see it before then, add `?preview` to the URL (works locally and on the live site — just don't send her that link).

Production check:

```bash
npm run build && npm start
```

## Deploy (Vercel, free)

1. Push this folder to a private GitHub repo.
2. vercel.com → Add New → Project → import the repo → Deploy (no settings needed).
3. Open `https://your-site.vercel.app/?preview` on your own phone and scroll the whole thing once.
4. Send her the plain link (without `?preview`) whenever you like — it opens itself at midnight.

## Personalise it — one file

Everything personal lives in **`content/kira.ts`**. Search for `TODO(Poojan)`:

| What | Where |
|---|---|
| Her photos | See **Photos** below |
| Your song | `public/audio/birthday-song.mp3` |
| Photo-line captions | `trailPhotos` |
| Exhibition wall labels | `exhibits` |
| Memories / dates / optional memory photos | `memories` |
| Ledger jokes, audit report | `ledger` |
| The little things | `littleThings` |
| The letter (please rewrite in your own voice) | `letter` |
| Credits, last line, secret wish | `credits`, `finalLine`, `secretWish` |
| Unlock moment | `unlockAt` |

## Photos (built for 60, works with any number)

1. Delete the 13 placeholder images in the **`photos/`** folder (project root, not `public/`).
2. Copy in all of Kira's photos — JPG, PNG, WebP or AVIF, any size, any names. **iPhone HEIC files must be exported as JPG first.**
3. They're used in filename order, so rename them `01.jpg`, `02.jpg` … (or `01_beach.jpg` …) to choose the order.
4. Run `npm run photos` (it also runs automatically on `npm run dev` / `npm run build`).

This creates small thumbnails (`public/photos/thumb/`) and full-size versions (`public/photos/md/` for the wall, `public/photos/full/`), fixes phone rotation, and records each photo's shape and colour so nothing jumps while loading. Unchanged photos are skipped on re-runs.

Where they appear:
- **22 of them** ride the photo train (`trainCarriages`).
- **All of them** in the photo wall (2 columns on phones, 3 on tablets, 4 on desktop), each opens full screen on tap; "View all as a grid" shows every photo at once.
- **5 of them** in "The world through my eyes" — choose them by number in `exhibits` (`photo: 14`).
- Memories can show one too (`photo: 21` in `memories`).
- Captions (shown in the full-screen view): set specific ones in `captions` in `content/kira.ts` (`{ 1: "first selfie" }`); the rest get a sweet default.

The original big files in `photos/` are git-ignored; only the optimised copies get deployed.

## The chapters

0. **Front door** — "For Kira" with a countdown while locked; then a thin line fills as photos load and an **Open** button appears (this tap also starts the song).
1. **Opening** — the quote darkens word by word as she scrolls, then "Happy birthday, Kira." Tap her name: it changes into each of her nicknames.
2. **The photo train** — the template's original photo line, back as its own section: one track (the same curve) with 22 photo carriages, one per year, picked evenly from all your photos. Drag it, hover to slow it, tap a carriage to open the photo. Change the count with `trainCarriages` in `content/kira.ts`.
3. **{N} frames of you** — every photo in calm columns that drift slightly as she scrolls. Tap to open full screen (swipe / arrows / Esc).
4. **The world through my eyes** — five favourites, large, each with a short gallery-style label.
5. **How we got here** — your story as a simple timeline; a thin line fills as she reads.
6. **The economics of loving you** — a tidy annual report: balance sheet, happiness P&L, a depreciation chart she can drag, and the auditor's opinion.
7. **Little things** — cards she taps open one at a time.
8. **A letter** — large type on a dark page; each paragraph comes up as she reaches it.
9. **The end** — credits, the last line, 22 candles to blow out, a secret wish, and "Start again".

Hidden: small ✦ notes in the photo and economics sections, and the nickname tap.

## Engineering notes

- `components/train/MarqueeAlongSvgPath.tsx` is the template's original `LineCmp` refactored: hooks were called inside `.map()`, scroll speed watched a non-scrolling div, and there was no tap support.

- Every GSAP effect lives in `gsap.context()` / `matchMedia()` and is reverted on unmount; observers and listeners are cleaned up.
- Lenis smooths desktop wheels only; phones keep native momentum scrolling. `svh` units + `ignoreMobileResize` avoid URL-bar jumps.
- `prefers-reduced-motion`: no pins or scrubs, everything readable as a normal page.
- Removed: Spline, Three.js/R3F, page-flip, howler, balloons, confetti, parallax-tilt, framer-motion (duplicate of motion), the old iframe pages and the template's song/assets.
