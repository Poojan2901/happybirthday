"use client";
import { useCallback, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { lockScroll } from "@/lib/scroll";
import type { Photo } from "@/content/kira";

/** Overlays live on <body> so no section's stacking context can cover them. */
const noop = () => () => {};
function ToBody({ children }: { children: ReactNode }) {
  const client = useSyncExternalStore(noop, () => true, () => false);
  return client ? createPortal(children, document.body) : null;
}

/** Full-size photo viewer: swipe, arrow keys, Esc. Neighbours are preloaded. */
export function Lightbox({
  items, index, onChange, onClose,
}: { items: Photo[]; index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  const open = index !== null;
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);

  const step = useCallback(
    (d: number) => index !== null && onChange((index + d + items.length) % items.length),
    [index, items.length, onChange]
  );

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); lockScroll(false); };
  }, [open, onClose, step]);

  // warm up the next and previous photo
  useEffect(() => {
    if (index === null) return;
    [1, -1].forEach((d) => { const img = new Image(); img.src = items[(index + d + items.length) % items.length].full; });
  }, [index, items]);

  const item = index !== null ? items[index] : null;

  return (
    <ToBody>
    <AnimatePresence>
      {item && (
        <motion.div
          className="lightbox"
          role="dialog" aria-modal="true" aria-label={`Photo ${item.n}: ${item.caption}`}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          <motion.figure
            key={item.full}
            className="lightbox__card"
            initial={{ y: 30, scale: 0.94, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lightbox__img" style={{
              aspectRatio: `${item.w} / ${item.h}`,
              width: `min(92vw, 60rem, calc(74svh * ${(item.w / item.h).toFixed(4)}))`,
              backgroundColor: item.color,
              backgroundImage: `url(${item.thumb})`,
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.full} alt={item.caption} decoding="async" />
            </div>
            <figcaption><span className="hand">{item.caption}</span></figcaption>
          </motion.figure>
          <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => step(-1)} aria-label="Previous photo">‹</button>
            <span>{String(index! + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
            <button onClick={() => step(1)} aria-label="Next photo">›</button>
            <button ref={closeBtn} onClick={onClose} className="lightbox__close">Close</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </ToBody>
  );
}

/** Every photo at once, as a contact sheet. Tapping one opens it in the Lightbox. */
export function PhotoIndex({
  items, open, onPick, onClose,
}: { items: Photo[]; open: boolean; onPick: (i: number) => void; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); lockScroll(false); };
  }, [open, onClose]);

  return (
    <ToBody>
    <AnimatePresence>
      {open && (
        <motion.div
          className="pindex" role="dialog" aria-modal="true" aria-label="All photos"
          data-lenis-prevent
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <header className="pindex__head">
            <h3 className="display">All {items.length}</h3>
            <button onClick={onClose} className="lightbox__close">Close</button>
          </header>
          <div className="pindex__grid">
            {items.map((p, i) => (
              <motion.button
                key={p.thumb}
                className="pindex__cell"
                style={{ backgroundColor: p.color }}
                onClick={() => onPick(i)}
                aria-label={`Open photo ${p.n}: ${p.caption}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.min(i, 40) * 0.012, duration: 0.35 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" loading="lazy" decoding="async" />
                <span>{String(p.n).padStart(2, "0")}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
    </ToBody>
  );
}
