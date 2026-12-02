"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, MOTION_OK } from "@/lib/gsap";
import { ledger, her, me } from "@/content/kira";
import { Secret } from "@/components/system/Toast";

const inr = (n: number) => "₹" + Math.abs(n).toLocaleString("en-IN");
const net = ledger.pnl.reduce((s, r) => s + r.amount, 0);
const Inf = () => <span className="inf">∞</span>;

/** 05 — The economics of loving you, presented as a tidy annual report. */
export function ChEconomics() {
  const root = useRef<HTMLElement>(null);
  const [years, setYears] = useState(10);
  const [audited, setAudited] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".ec__num").forEach((el) => {
        const target = Number(el.dataset.value);
        const o = { v: 0 };
        ScrollTrigger.create({
          trigger: el, start: "top 92%", once: true,
          onEnter: () => gsap.to(o, {
            v: Math.abs(target), duration: 1.4, ease: "power2.out",
            onUpdate: () => { el.textContent = (target < 0 ? "−" : "") + inr(Math.round(o.v)); },
          }),
        });
      });
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(".ec__card", {
          opacity: 0, y: 30, stagger: 0.08, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: ".ec__grid", start: "top 80%", once: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  // depreciation chart
  const maxY = 50, cw = 600, ch = 220;
  const book = (y: number) => Math.max(0, 100 - y * 2);
  const ours = (y: number) => 100 * Math.pow(1.06, y);
  const sx = (y: number) => 8 + (y / maxY) * (cw - 16);
  const sy = (v: number, max: number) => ch - 16 - (v / max) * (ch - 40);
  const maxV = ours(maxY);
  const path = (f: (y: number) => number, to: number, scale: (v: number) => number) =>
    Array.from({ length: to + 1 }, (_, y) => `${y ? "L" : "M"}${sx(y).toFixed(1)} ${scale(f(y)).toFixed(1)}`).join(" ");
  const logScale = (v: number) => sy(Math.log(v / 100 + 1), Math.log(maxV / 100 + 1));
  const bookScale = (v: number) => sy(v / 100, 1) * 0.5 + (ch - 16) * 0.5;

  return (
    <section id="economics" className="chapter ec" data-chapter="Economics" data-theme="pampas" ref={root}>
      <header className="sec-head">
        <p className="sec-num">05</p>
        <div>
          <h2 className="sec-title">The economics of loving you</h2>
          <p className="sec-lede">
            Annual report for the year ending 3 December 2026. Prepared by {me.name}, an unqualified accountant, for {her.name}, a future CMA who will absolutely find the mistakes.
          </p>
        </div>
        <Secret note="These statements have not been reviewed by a real CMA. Yet." style={{ right: 0, top: 0 }} />
      </header>

      <div className="ec__grid">
        <article className="ec__card">
          <h3>Balance sheet</h3>
          <p className="ec__sub">Assets</p>
          {ledger.assets.map((r) => <div className="ec__row" key={r.label}><span>{r.label}</span><b><Inf /></b></div>)}
          <p className="ec__sub">Liabilities</p>
          {ledger.liabilities.map((r) => <div className="ec__row" key={r.label}><span>{r.label}</span><b><Inf /></b></div>)}
          <div className="ec__row ec__total"><span>Equity</span><b className="ec__you">you</b></div>
        </article>

        <article className="ec__card">
          <h3>Happiness, profit and loss</h3>
          {ledger.pnl.map((r) => (
            <div className="ec__row" key={r.label}>
              <span>{r.label}</span>
              <b className={`ec__num${r.amount < 0 ? " neg" : ""}`} data-value={r.amount}>{(r.amount < 0 ? "−" : "") + inr(r.amount)}</b>
            </div>
          ))}
          <div className="ec__row ec__total">
            <span>Net happiness</span>
            <b className="ec__num" data-value={net}>{inr(net)}</b>
          </div>
          <p className="ec__fine">Retained in full. No dividends will ever be paid to anyone else.</p>
        </article>

        <article className="ec__card ec__wide">
          <div className="ec__chartHead">
            <div>
              <h3>Depreciation schedule</h3>
              <p className="ec__fine">Textbooks say every asset loses value over time. Move the slider to test that.</p>
            </div>
            <dl className="ec__stats">
              <div><dt>Years from today</dt><dd>{years}</dd></div>
              <div><dt>Depreciation charged</dt><dd>₹0</dd></div>
              <div><dt>Return on emotional investment</dt><dd><Inf /></dd></div>
            </dl>
          </div>
          <svg viewBox={`0 0 ${cw} ${ch}`} className="ec__chart" role="img"
            aria-label={`After ${years} years a textbook asset is worth ${book(years)} percent; my love keeps growing.`}>
            {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="8" x2={cw - 8} y1={16 + g * (ch - 40)} y2={16 + g * (ch - 40)} className="grid" />)}
            <path d={path(book, maxY, bookScale)} className="book" />
            <path d={path(ours, years, logScale)} className="ours" />
            <circle cx={sx(years)} cy={logScale(ours(years))} r="5" className="dot" />
          </svg>
          <div className="ec__legend"><span className="l-ours">My love for you</span><span className="l-book">A textbook asset</span></div>
          <input className="ec__range" type="range" min={0} max={maxY} value={years} onChange={(e) => setYears(Number(e.target.value))} aria-label="Years from today" />
        </article>

        <article className="ec__card ec__wide ec__audit">
          <h3>Auditor&rsquo;s opinion</h3>
          {!audited ? (
            <button className="btn-solid" onClick={() => setAudited(true)}>Request the opinion</button>
          ) : (
            <div className="ec__report">
              <p className="ec__stamp">Unqualified opinion</p>
              {ledger.audit.map((t) => <p key={t}>{t}</p>)}
              <p className="ec__sign">{me.name}, auditor (extremely biased)</p>
            </div>
          )}
        </article>
      </div>

      <ol className="ec__notes">
        {ledger.footnotes.map((f) => <li key={f}>{f}</li>)}
      </ol>
    </section>
  );
}
