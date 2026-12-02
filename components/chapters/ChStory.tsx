"use client";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, MOTION_OK } from "@/lib/gsap";
import { memories, photo } from "@/content/kira";

/** 04 — How we got here. A single line fills as she reads down the story. */
export function ChStory() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".st__fill", { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: ".st__list", start: "top 60%", end: "bottom 60%", scrub: true },
      });
      gsap.utils.toArray<HTMLElement>(".st__item").forEach((item) => {
        ScrollTrigger.create({ trigger: item, start: "top 60%", toggleClass: { targets: item, className: "is-on" } });
      });
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>(".st__item").forEach((item) => {
          gsap.from(item.querySelectorAll(".st__body > *"), {
            opacity: 0, y: 16, stagger: 0.08, duration: 0.7, ease: "power2.out",
            scrollTrigger: { trigger: item, start: "top 80%", once: true },
          });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="story" className="chapter st" data-chapter="Our story" data-theme="ivory" ref={root}>
      <header className="sec-head">
        <p className="sec-num">04</p>
        <div>
          <h2 className="sec-title">How we got here</h2>
          <p className="sec-lede">Not every chapter was easy. Every one of them led to you.</p>
        </div>
      </header>

      <div className="st__list">
        <span className="st__rail" aria-hidden="true"><span className="st__fill" /></span>
        <ol>
        {memories.map((m, i) => (
          <li className="st__item" key={i}>
            <span className="st__dot" aria-hidden="true" />
            <div className="st__body">
              <p className="st__when">{m.when}</p>
              <h3>{m.title}</h3>
              <p className="st__text">{m.body}</p>
              {m.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="st__photo" src={photo(m.photo).md} alt={m.title} loading="lazy" />
              )}
            </div>
          </li>
        ))}
        </ol>
      </div>
    </section>
  );
}
