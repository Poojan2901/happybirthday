"use client";
import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { Gate } from "@/components/system/Gate";
import { SmoothScroll } from "@/components/system/SmoothScroll";
import { ThemeDirector } from "@/components/system/ThemeDirector";
import { Toast } from "@/components/system/Toast";
import { ChOpening } from "@/components/chapters/ChOpening";
import { ChTrain } from "@/components/chapters/ChTrain";
import { ChPhotos } from "@/components/chapters/ChPhotos";
import { ChFavourites } from "@/components/chapters/ChFavourites";
import { ChStory } from "@/components/chapters/ChStory";
import { ChEconomics } from "@/components/chapters/ChEconomics";
import { ChLittleThings } from "@/components/chapters/ChLittleThings";
import { ChLetter } from "@/components/chapters/ChLetter";
import { ChEnding } from "@/components/chapters/ChEnding";

/**
 * Re-measure every trigger once fonts and the gate are done, and whenever
 * the story changes height (the audit report opening, little things cards
 * opening) so every pinned chapter below stays perfectly in sync.
 */
function RefreshOnReady() {
  useEffect(() => {
    const refresh = () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); };
    document.fonts?.ready.then(refresh);
    window.addEventListener("kira:open", refresh);
    window.addEventListener("load", refresh);

    // Watch the un-pinned content blocks (pins change spacer heights themselves,
    // so observing them would loop).
    let t: ReturnType<typeof setTimeout>;
    const heights = new Map<Element, number>();
    const ro = new ResizeObserver((entries) => {
      let changed = false;
      for (const e of entries) {
        const h = Math.round(e.contentRect.height);
        if (heights.has(e.target) && heights.get(e.target) !== h) changed = true;
        heights.set(e.target, h);
      }
      if (changed) { clearTimeout(t); t = setTimeout(refresh, 150); }
    });
    document.querySelectorAll(".ec__grid, .lt__grid, .ph__wall").forEach((el) => ro.observe(el));

    return () => {
      clearTimeout(t); ro.disconnect();
      window.removeEventListener("kira:open", refresh);
      window.removeEventListener("load", refresh);
    };
  }, []);
  return null;
}

export default function Experience() {
  return (
    <>
      <Gate onBegin={() => {}}>
        <SmoothScroll />
        <main className="story">
          <ChOpening />
          <ChTrain />
          <ChPhotos />
          <ChFavourites />
          <ChStory />
          <ChEconomics />
          <ChLittleThings />
          <ChLetter />
          <ChEnding />
        </main>
        <ThemeDirector />
        <RefreshOnReady />
      </Gate>
      <Toast />
    </>
  );
}