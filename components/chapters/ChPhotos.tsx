"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { photos } from "@/content/kira";
import { Lightbox, PhotoIndex } from "@/components/system/Lightbox";
import { Secret } from "@/components/system/Toast";

/** Column count by width: 2 on phones, 3 on tablets, 4 on desktop. */
function useColumns() {
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const qs = [window.matchMedia("(max-width: 599px)"), window.matchMedia("(max-width: 1023px)")];
    const read = () => setCols(qs[0].matches ? 2 : qs[1].matches ? 3 : 4);
    read();
    qs.forEach((q) => q.addEventListener("change", read));
    return () => qs.forEach((q) => q.removeEventListener("change", read));
  }, []);
  return cols;
}

/**
 * 02 — Every photo, calm and in full colour. Photos are dealt into
 * columns that drift at slightly different speeds as she scrolls,
 * so the wall feels alive without anything overlapping.
 */
export function ChPhotos() {
  const root = useRef<HTMLElement>(null);
  const cols = useColumns();
  const [open, setOpen] = useState<number | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);

  const columns = useMemo(() => {
    const out: { i: number }[][] = Array.from({ length: cols }, () => []);
    photos.forEach((_, i) => out[i % cols].push({ i }));
    return out;
  }, [cols]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>(".ph__col").forEach((col, c) => {
          const drift = c % 2 === 0 ? -60 : 60;
          gsap.fromTo(col, { y: -drift }, {
            y: drift, ease: "none",
            scrollTrigger: { trigger: ".ph__wall", start: "top bottom", end: "bottom top", scrub: true },
          });
        });
        gsap.utils.toArray<HTMLElement>(".ph__item").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 30, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
        });
      });
    }, root);
    return () => ctx.revert();
  }, [cols]);

  return (
    <section id="photos" className="chapter ph" data-chapter="Photos" data-theme="ivory" ref={root}>
      <header className="sec-head">
        <p className="sec-num">02</p>
        <div>
          <h2 className="sec-title">{photos.length} frames of you</h2>
          <p className="sec-lede">
            I kept every one of these some because you look beautiful most because I remember exactly how I felt when I first saw them tap any photo to see it properly
          </p>
          <button className="btn-quiet" onClick={() => setIndexOpen(true)}>View all as a grid</button>
        </div>
        <Secret note="You were the reason my gallery ran out of storage." style={{ right: 0, top: 0 }} />
      </header>

      <div className="ph__wall" style={{ "--cols": cols } as React.CSSProperties}>
        {columns.map((col, c) => (
          <div className="ph__col" key={c}>
            {col.map(({ i }) => {
              const p = photos[i];
              return (
                <button key={p.thumb} className="ph__item" onClick={() => setOpen(i)} aria-label={`Open photo ${p.n}`}>
                  <span className="ph__frame" style={{ aspectRatio: `${p.w} / ${p.h}`, backgroundColor: p.color }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.md}
                      alt={p.caption}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="ph__cap">{String(p.n).padStart(2, "0")}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <PhotoIndex items={photos} open={indexOpen} onPick={setOpen} onClose={() => setIndexOpen(false)} />
      <Lightbox items={photos} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </section>
  );
}
