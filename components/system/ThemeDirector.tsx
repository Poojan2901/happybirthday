"use client";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Each chapter declares a mood; the whole page cross-fades into it. */
export const THEMES = {
  ivory:  { bg: "#faf9f5", fg: "#141413", muted: "#73726c", line: "rgba(20,20,19,0.12)" },
  pampas: { bg: "#f0eee6", fg: "#141413", muted: "#6b6a64", line: "rgba(20,20,19,0.12)" },
  oat:    { bg: "#e8e1d3", fg: "#141413", muted: "#5f5d57", line: "rgba(20,20,19,0.14)" },
  slate:  { bg: "#1f1e1d", fg: "#f0eee6", muted: "#a3a19a", line: "rgba(240,238,230,0.14)" },
} as const;
export type ThemeName = keyof typeof THEMES;

export function ThemeDirector() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const apply = (name: ThemeName) => {
      const t = THEMES[name];
      gsap.to(root, {
        "--bg": t.bg, "--fg": t.fg, "--muted": t.muted, "--line": t.line,
        duration: reduce ? 0 : 0.9, ease: "power2.inOut", overwrite: "auto",
      });
      meta?.setAttribute("content", t.bg);
    };
    const triggers = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]")).map((el) =>
      ScrollTrigger.create({
        trigger: el, start: "top 50%", end: "bottom 50%",
        onToggle: (self) => self.isActive && apply(el.dataset.theme as ThemeName),
      })
    );
    return () => triggers.forEach((t) => t.kill());
  }, []);
  return null;
}
