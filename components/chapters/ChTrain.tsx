"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { trainPhotos } from "@/content/kira";
import MarqueeAlongSvgPath from "@/components/train/MarqueeAlongSvgPath";
import { Lightbox } from "@/components/system/Lightbox";

// The original curve from the template's photo line, unchanged.
const TRACK =
  "M1 209.434C58.5872 255.935 387.926 325.938 482.583 209.434C600.905 63.8051 525.516 -43.2211 427.332 19.9613C329.149 83.1436 352.902 242.723 515.041 267.302C644.752 286.966 943.56 181.94 995 156.5";

/** About this many carriages are on the track at any moment. */
const SLOTS = 24;

/**
 * 01 — The photo train. One track, one train carrying every photo.
 * If there are more photos than fit on the track, the train is simply longer:
 * the rest wait off-screen and roll on one after another.
 * Drag to push it along, hover to slow it down, tap a carriage to open it.
 */
export function ChTrain() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  const cars = trainPhotos;
  // very few photos? repeat them so the track never looks empty
  const repeat = cars.length < 14 ? Math.ceil(14 / cars.length) : 1;
  const size = Math.min(1, Math.sqrt(22 / Math.min(cars.length * repeat, SLOTS)));

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.set(".train__track", { strokeDasharray: 1, strokeDashoffset: 1 });
        gsap.set(".train__car", { opacity: 0, scale: 0.8 });
        gsap.timeline({ scrollTrigger: { trigger: ".train__wrap", start: "top 75%", once: true } })
          .to(".train__track", { strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut" })
          .to(".train__car", { opacity: 1, scale: 1, stagger: { each: 0.02, from: "start" }, duration: 0.5, ease: "power2.out" }, 0.5);
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="train" className="chapter train" data-chapter="Photo train" data-theme="ivory" ref={root}>
      <header className="sec-head">
        <p className="sec-num">01</p>
        <div>
          <h2 className="sec-title">The photo train</h2>
          <p className="sec-lede">
            {cars.length === 22 ? "                           " : `                                         `}                                                                                                 
          </p>
        </div>
      </header>

      <div className="train__wrap" style={{ "--car": size } as React.CSSProperties}>
        <MarqueeAlongSvgPath
          path={TRACK}
          viewBox="0 0 996 330"
          baseVelocity={4}
          repeat={repeat}
          visibleSlots={SLOTS}
          rotate="upright"
          onItemTap={(k) => setOpen(k)}
          paused={open !== null}
          className="train__rail"
        >
          {cars.map((p) => (
            <figure key={p.thumb} className="train__car">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.thumb} alt={p.caption} draggable={false} loading="lazy" decoding="async" style={{ backgroundColor: p.color }} />
            </figure>
          ))}
        </MarqueeAlongSvgPath>
      </div>

      <Lightbox items={cars} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </section>
  );
}