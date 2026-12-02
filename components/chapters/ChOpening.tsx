"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION_OK } from "@/lib/gsap";
import { her } from "@/content/kira";
import { whisper } from "@/components/system/Toast";

const QUOTE = "Out of all the days in the calendar this one will always be my favourite";

/**
 * 01 — Opening. A pinned page of type: the quote darkens word by word
 * as she scrolls, then gives way to the birthday line.
 */
export function ChOpening() {
  const root = useRef<HTMLElement>(null);
  const [nick, setNick] = useState<string | null>(null);
  const taps = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const words = gsap.utils.toArray<HTMLElement>(".op__quote .w");
        gsap.set(words, { opacity: 0.16 });
        gsap.set(".op__wish > *", { opacity: 0, y: 24 });
        gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=200%", scrub: 0.6, pin: ".op__stage" },
        })
          .to(words, { opacity: 1, stagger: 0.1, duration: 0.3, ease: "none" })
          .to(".op__hint", { opacity: 0, duration: 0.2 }, 0)
          .to(".op__quote", { opacity: 0, y: -40, duration: 0.6 }, "+=0.4")
          .to(".op__wish > *", { opacity: 1, y: 0, stagger: 0.15, duration: 0.6, ease: "power2.out" }, "-=0.2")
          .to({}, { duration: 0.6 });
      });
    }, root);
    return () => { ctx.revert(); clearTimeout(timer.current); };
  }, []);

  const tapName = () => {
    const list = her.nicknames;
    setNick(list[taps.current++ % list.length]);
    if (taps.current === list.length) whisper("All of them are you. All of them are mine.");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNick(null), 1500);
  };

  return (
    <section id="opening" className="chapter op" data-chapter="Opening" data-theme="ivory" ref={root}>
      <div className="op__stage">
        <p className="op__quote" aria-label={QUOTE}>
          {QUOTE.split(" ").map((w, i) => <span key={i} className="w" aria-hidden="true">{w} </span>)}
        </p>

        <div className="op__wish">
          <p className="op__date">3 December 2026</p>
          <h1 className="op__title">
            Happy birthday{" "}
            <span className="op__nowrap"><button className="op__name" onClick={tapName} aria-label={`${her.name} Tap for a secret.`}>
              <span className={nick ? "is-hidden" : ""}>{her.name}</span>
              {nick && <span className="op__nick" aria-hidden="true">{nick}</span>}
            </button> </span>
          </h1>
          <p className="op__sub">You&rsquo;re {her.turning} today this is a small website about you a present for you take your time</p>
        </div>

        <p className="op__hint" aria-hidden="true">Scroll slowly</p>
      </div>
    </section>
  );
}
