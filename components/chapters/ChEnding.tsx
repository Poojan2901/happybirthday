"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { credits, finalLine, secretWish, her, me } from "@/content/kira";
import { scrollToTarget } from "@/lib/scroll";

/** 07 — Credits, the last line, and 22 small candles to blow out. */
export function ChEnding() {
  const root = useRef<HTMLElement>(null);
  const [out, setOut] = useState(0);
  const [blowing, setBlowing] = useState(false);
  const n = her.turning;
  const done = out >= n;

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".en__credit", {
          opacity: 0, y: 14, stagger: 0.08, duration: 0.7, ease: "power2.out",
          scrollTrigger: { trigger: ".en__credits", start: "top 80%", once: true },
        });
        gsap.fromTo(".en__line", { opacity: 0.15 }, {
          opacity: 1, ease: "none", scrollTrigger: { trigger: ".en__line", start: "top 85%", end: "top 45%", scrub: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const blow = () => {
    if (blowing || done) return;
    setBlowing(true);
    for (let k = 1; k <= n; k++) setTimeout(() => setOut(k), 80 * k);
    setTimeout(() => setBlowing(false), 80 * n + 50);
  };

  const replay = () => {
    scrollToTarget(0);
    setTimeout(() => setOut(0), 2500);
  };

  return (
    <section id="ending" className="chapter en" data-chapter="The end" data-theme="ivory" ref={root}>
      <div className="en__credits">
        <p className="en__title">A universe made for you</p>
        <dl>
          {credits.map((c) => (
            <div className="en__credit" key={c.role}><dt>{c.role}</dt><dd>{c.name}</dd></div>
          ))}
        </dl>
      </div>

      <p className="en__line">{finalLine}</p>

      <div className={`en__wish${done ? " is-done" : ""}`}>
        <p className="en__ask">{done ? `Happy birthday, ${her.name}.` : "Make a wish first."}</p>
        <div className="en__candles" role="img" aria-label={`${n - out} of ${n} candles still lit`}>
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={`en__candle${i < out ? " out" : ""}`} style={{ "--d": `${(i % 5) * 0.2}s` } as React.CSSProperties} />
          ))}
        </div>
        <p className="en__help" aria-live="polite">{done ? secretWish : `${n} candles, one for every year.`}</p>
        {!done ? (
          <button className="btn-solid" onClick={blow} disabled={blowing}>Blow out the candles</button>
        ) : (
          <button className="btn-quiet" onClick={replay}>Start again from the top</button>
        )}
      </div>

      <p className="en__sig">Made in {me.city}, for {her.name}.</p>
    </section>
  );
}
