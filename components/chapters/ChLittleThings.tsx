"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { littleThings } from "@/content/kira";

/** 05 — Little things. Like a box of kaju katli: one at a time. Tap a card to open it. */
export function ChLittleThings() {
  const root = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState<number[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".lt__card", {
          opacity: 0, y: 30, stagger: 0.06, duration: 0.8, ease: "power3.out",
          scrollTrigger: { trigger: ".lt__grid", start: "top 80%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const toggle = (i: number) => setOpened((o) => (o.includes(i) ? o : [...o, i]));
  const all = opened.length === littleThings.length;

  return (
    <section id="little-things" className="chapter lt" data-chapter="Little things" data-theme="oat" ref={root}>
      <header className="sec-head">
        <p className="sec-num">06</p>
        <div>
          <h2 className="sec-title">{littleThings.length} little things</h2>
          <p className="sec-lede">Like a box of kaju katli, Kajukatli: one at a time. Tap a card to open it.</p>
          <p className="lt__count" aria-live="polite">
            {all ? "All opened. There are a thousand more where these came from." : `${opened.length} of ${littleThings.length} opened`}
          </p>
        </div>
      </header>

      <div className="lt__grid">
        {littleThings.map((t, i) => {
          const isOpen = opened.includes(i);
          return (
            <button
              key={i}
              className={`lt__card${isOpen ? " is-open" : ""}`}
              onClick={() => toggle(i)}
              aria-expanded={isOpen}
              aria-label={isOpen ? t : `Open little thing ${i + 1}`}
            >
              <span className="lt__n">{String(i + 1).padStart(2, "0")}</span>
              <span className="lt__face">{isOpen ? t : "Tap to open"}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
