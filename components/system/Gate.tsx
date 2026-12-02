"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { her, unlockAt, photos, exhibits, photo } from "@/content/kira";

type Phase = "pending" | "locked" | "loading" | "ready" | "open";
const pad = (n: number) => String(n).padStart(2, "0");

function preload(srcs: string[], onEach: () => void) {
  return Promise.all(srcs.map((src) => new Promise<void>((res) => {
    const img = new Image();
    img.onload = img.onerror = () => { onEach(); res(); };
    img.src = src;
  })));
}

/**
 * A quiet front door: countdown while locked, then a single line that
 * fills as the first photos load, then "Open". That tap starts the song.
 * The story mounts (invisible) underneath while loading, so every scroll
 * effect is measured before she sees it.
 */
export function Gate({ children, onBegin }: { children: ReactNode; onBegin: () => void }) {
  const [phase, setPhase] = useState<Phase>("pending");
  const [left, setLeft] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const gateRef = useRef<HTMLDivElement>(null);
  const target = new Date(unlockAt).getTime();

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const preview = new URLSearchParams(location.search).has("preview");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only decision (needs URL + clock)
    setShowPreview(process.env.NODE_ENV !== "production" || preview);
    const remaining = target - Date.now();
    if (remaining <= 0 || preview) setPhase("loading");
    else { setLeft(remaining); setPhase("locked"); }
  }, [target]);

  useEffect(() => {
    if (phase !== "locked") return;
    const id = setInterval(() => {
      const r = target - Date.now();
      if (r <= 0) { clearInterval(id); setPhase("loading"); } else setLeft(r);
    }, 1000);
    return () => clearInterval(id);
  }, [phase, target]);

  useEffect(() => {
    if (phase !== "loading") return;
    const srcs = Array.from(new Set([
      ...photos.slice(0, 18).map((p) => p.thumb),
      ...exhibits.slice(0, 2).map((e) => photo(e.photo).full),
    ]));
    let loaded = 0, done = false, shown = 0, raf = 0;
    const start = performance.now();
    preload(srcs, () => { loaded++; }).then(() => { done = true; });
    const tick = () => {
      const timeP = Math.min(1, (performance.now() - start) / 1800);
      const goal = Math.min(timeP, done ? 1 : loaded / srcs.length);
      shown += (goal - shown) * 0.12;
      setProgress(shown);
      if (shown > 0.995 && done && timeP >= 1) { setProgress(1); setPhase("ready"); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("is-gated", phase !== "open");
    root.style.overflow = phase === "open" ? "" : "hidden";
  }, [phase]);

  const open = useCallback(() => {
    onBegin(); // inside the click → allowed to start audio on iOS
    window.scrollTo(0, 0);
    const finish = () => {
      setPhase("open");
      requestAnimationFrame(() => window.dispatchEvent(new Event("kira:open")));
    };
    const el = gateRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    gsap.timeline({ onComplete: finish })
      .to(el.querySelector(".gate__inner"), { opacity: 0, y: -10, duration: 0.5, ease: "power2.in" })
      .to(el, { opacity: 0, duration: 0.7, ease: "power1.inOut" });
  }, [onBegin]);

  const days = Math.floor(left / 86400000);
  const hours = Math.floor((left / 3600000) % 24);
  const mins = Math.floor((left / 60000) % 60);
  const secs = Math.floor((left / 1000) % 60);
  const mountStory = phase === "loading" || phase === "ready" || phase === "open";

  return (
    <>
      {mountStory && children}
      {phase !== "open" && (
        <div className="gate" ref={gateRef} role="dialog" aria-modal="true" aria-label="Welcome">
          <div className="gate__inner">
            <p className="gate__for">For My Love My {her.name}</p>

            {phase === "locked" && (
              <>
                <div className="gate__timer" role="timer">
                  <div><b>{pad(days)}</b><span>days</span></div>
                  <div><b>{pad(hours)}</b><span>hours</span></div>
                  <div><b>{pad(mins)}</b><span>minutes</span></div>
                  <div><b>{pad(secs)}</b><span>seconds</span></div>
                </div>
              </>
            )}

            {(phase === "loading" || phase === "ready") && (
              <>
                <h1 className="gate__title">Twenty-two years<br />and counting</h1>
                <div className="gate__bar" aria-hidden="true"><i style={{ transform: `scaleX(${progress})` }} /></div>
                <button className="btn-solid gate__open" onClick={open} disabled={phase !== "ready"}>
                  {phase === "ready" ? "Open" : "Preparing"}
                </button>
              </>
            )}
          </div>

          {phase === "locked" && showPreview && (
            <button className="gate__preview" onClick={() => setPhase("loading")}>Preview (only you see this)</button>
          )}
        </div>
      )}
    </>
  );
}
