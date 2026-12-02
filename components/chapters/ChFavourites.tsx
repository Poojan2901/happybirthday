"use client";
import { useEffect, useRef } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { exhibits, photo } from "@/content/kira";

/** 03 — Five favourites, each given room to breathe, with a short wall label. */
export function ChFavourites() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>(".fav__row").forEach((row) => {
          gsap.fromTo(row.querySelector(".fav__img"),
            { clipPath: "inset(12% 8% 12% 8% round 10px)" },
            { clipPath: "inset(0% 0% 0% 0% round 10px)", ease: "none", scrollTrigger: { trigger: row, start: "top 90%", end: "center 55%", scrub: true } });
          gsap.fromTo(row.querySelector(".fav__img img"),
            { scale: 1.12 },
            { scale: 1, ease: "none", scrollTrigger: { trigger: row, start: "top bottom", end: "bottom top", scrub: true } });
          gsap.from(row.querySelectorAll(".fav__text > *"), {
            opacity: 0, y: 20, stagger: 0.08, duration: 0.8, ease: "power2.out",
            scrollTrigger: { trigger: row, start: "top 70%", once: true },
          });
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="favourites" className="chapter fav" data-chapter="Favourites" data-theme="pampas" ref={root}>
      <header className="sec-head">
        <p className="sec-num">03</p>
        <div>
          <h2 className="sec-title">The world through my eyes</h2>
          <p className="sec-lede">If I could only keep five, I&rsquo;d keep these. A small exhibition with one visitor.</p>
        </div>
      </header>

      <div className="fav__list">
        {exhibits.map((w, i) => {
          const p = photo(w.photo);
          return (
            <article className="fav__row" key={i}>
              <figure className="fav__img" style={{ aspectRatio: "4 / 5", backgroundColor: p.color }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.full} alt={w.title} loading="lazy" decoding="async" />
              </figure>
              <div className="fav__text">
                <p className="fav__no">No. {i + 1}</p>
                <h3>{w.title}</h3>
                <p className="fav__medium">{w.medium}</p>
                <p className="fav__note">{w.note}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
