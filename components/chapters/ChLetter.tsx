"use client";
import { useEffect, useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { letter } from "@/content/kira";

/** 06 — The letter. No tricks: big type on a dark page, each paragraph comes up as she reaches it. */
export function ChLetter() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>(".le__body > *").forEach((p) => {
          gsap.fromTo(p, { opacity: 0.15 }, {
            opacity: 1, ease: "none",
            scrollTrigger: { trigger: p, start: "top 85%", end: "top 50%", scrub: true },
          });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="letter" className="chapter le" data-chapter="A letter" data-theme="slate" ref={root}>
      <header className="sec-head">
        <p className="sec-num">07</p>
        <div>
          <h2 className="sec-title">A letter</h2>
          <p className="sec-lede">Read this one slowly.</p>
        </div>
      </header>

      <article className="le__body">
        <p className="le__greet">{letter.greeting}</p>
        {letter.paragraphs.map((t) => <p key={t}>{t}</p>)}
        <p className="le__sign">
          <span>{letter.signOff}</span>
          <span className="le__name">{letter.signature}</span>
        </p>
      </article>
    </section>
  );
}
