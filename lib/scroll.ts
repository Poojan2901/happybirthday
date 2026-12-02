"use client";
import type Lenis from "lenis";

/** Tiny singleton so any component can pause / scroll the page. */
let lenis: Lenis | null = null;

export const setLenis = (l: Lenis | null) => { lenis = l; };
export const getLenis = () => lenis;

export function scrollToTarget(target: string | number | HTMLElement, immediate = false) {
  if (lenis) {
    lenis.scrollTo(target, { immediate, duration: immediate ? 0 : 2.2 });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
  else {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
  }
}

/** Reference-counted, so stacked overlays (index grid + lightbox) unlock correctly. */
let locks = 0;
export function lockScroll(locked: boolean) {
  locks = Math.max(0, locks + (locked ? 1 : -1));
  const on = locks > 0;
  if (lenis) { if (on) lenis.stop(); else lenis.start(); }
  document.documentElement.style.overflow = on ? "hidden" : "";
}
