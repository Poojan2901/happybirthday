"use client";

/**
 * MarqueeAlongSvgPath — the template's original photo line ("photo train"):
 * items travel along an SVG curve, can be dragged, slow down on hover and
 * speed up with scroll. Refactored from the template's LineCmp:
 *  • each item is its own component (the original called hooks inside .map())
 *  • scroll speed reads the real page scroll
 *  • a short press without movement calls onItemTap(index) (touch-friendly)
 *  • pauses off-screen / in hidden tabs; static with reduced motion
 *  • `rotate` chooses whether carriages tilt with the track ("auto") or stay upright
 *  • `visibleSlots` lets a train be longer than its track (any number of photos,
 *    one track): extra carriages wait off-screen and roll on in turn
 */
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  motion, type MotionValue, type SpringOptions,
  useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity,
} from "motion/react";
import { cn } from "@/lib/utils";

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

type Props = {
  children: React.ReactNode;
  className?: string;
  path: string;
  viewBox?: string;
  /** Draw the track itself. */
  track?: boolean;
  /** Speed in % of the track per second (negative = reverse). */
  baseVelocity?: number;
  slowdownOnHover?: boolean;
  slowDownFactor?: number;
  slowDownSpringConfig?: SpringOptions;
  useScrollVelocity?: boolean;
  repeat?: number;
  draggable?: boolean;
  dragSensitivity?: number;
  dragVelocityDecay?: number;
  rotate?: "auto" | "upright";
  /**
   * How many carriages sit on the track at once. If there are more items than
   * this, the train becomes longer than the track: the extra carriages wait
   * off-screen and roll on one after another, so everything shares ONE track
   * without shrinking or overlapping.
   */
  visibleSlots?: number;
  onItemTap?: (childIndex: number) => void;
  paused?: boolean;
};

export default function MarqueeAlongSvgPath({
  children, className, path, viewBox = "0 0 100 100", track = true,
  baseVelocity = 5, slowdownOnHover = true, slowDownFactor = 0.15,
  slowDownSpringConfig = { damping: 50, stiffness: 300 },
  useScrollVelocity = true, repeat = 1, draggable = true,
  dragSensitivity = 0.08, dragVelocityDecay = 0.97, rotate = "upright",
  visibleSlots, onItemTap, paused = false,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const baseOffset = useMotionValue(0);

  // scale the fixed-size viewBox stage to the wrapper width (no re-renders)
  useEffect(() => {
    const [, , vbW = 100, vbH = 100] = viewBox.split(" ").map(Number);
    const el = container.current, st = stage.current;
    if (!el || !st) return;
    const update = () => {
      const scale = el.clientWidth / vbW;
      st.style.width = `${vbW}px`;
      st.style.height = `${vbH}px`;
      st.style.transformOrigin = "top left";
      st.style.transform = `translate(0px, ${(el.clientHeight - vbH * scale) / 2}px) scale(${scale})`;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewBox]);

  const items = useMemo(() => {
    const arr = React.Children.toArray(children);
    return arr.flatMap((child, childIndex) =>
      Array.from({ length: repeat }, (_, r) => ({
        child, childIndex, hidden: r > 0, itemIndex: r * arr.length + childIndex, key: `${childIndex}-${r}`,
      }))
    );
  }, [children, repeat]);

  // Long train: each carriage gets a fixed slot and one lap is longer than the
  // visible track. Short train: carriages are spread evenly over the track.
  const longTrain = !!visibleSlots && items.length > visibleSlots;
  const slot = longTrain ? 100 / visibleSlots! : 100 / items.length;
  const loop = longTrain ? items.length * slot : 100;

  const { scrollY } = useScroll();
  const smoothVelocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4], { clamp: false });

  const hovered = useRef(false);
  const dragging = useRef(false);
  const dragVelocity = useRef(0);
  const hoverFactor = useMotionValue(1);
  const smoothHover = useSpring(hoverFactor, slowDownSpringConfig);
  const visible = useRef(true);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = container.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (!visible.current || paused || document.hidden) return;
    if (dragging.current && draggable) {
      baseOffset.set(baseOffset.get() + dragVelocity.current);
      dragVelocity.current *= 0.9;
      return;
    }
    hoverFactor.set(hovered.current && slowdownOnHover ? slowDownFactor : 1);
    let moveBy = reduced.current ? 0 : baseVelocity * (delta / 1000) * smoothHover.get();
    if (useScrollVelocity && !reduced.current) moveBy += moveBy * Math.abs(velocityFactor.get());
    if (draggable) {
      moveBy += dragVelocity.current;
      dragVelocity.current = Math.abs(dragVelocity.current) > 0.01 ? dragVelocity.current * dragVelocityDecay : 0;
    }
    baseOffset.set(baseOffset.get() + moveBy);
  });

  const last = useRef({ x: 0, y: 0 });
  const travelled = useRef(0);
  const onDown = (e: React.PointerEvent) => {
    travelled.current = 0;
    last.current = { x: e.clientX, y: e.clientY };
    if (!draggable) return;
    if (e.pointerType !== "touch") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging.current = true;
    dragVelocity.current = 0;
  };
  const onMove = (e: React.PointerEvent) => {
    const dx = e.clientX - last.current.x, dy = e.clientY - last.current.y;
    travelled.current += Math.hypot(dx, dy);
    last.current = { x: e.clientX, y: e.clientY };
    if (!draggable || !dragging.current) return;
    if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) return; // let vertical swipes scroll
    dragVelocity.current = dx * dragSensitivity;
  };
  const onUp = useCallback((e: React.PointerEvent) => {
    dragging.current = false;
    const t = e.currentTarget as HTMLElement;
    if (t.hasPointerCapture?.(e.pointerId)) t.releasePointerCapture(e.pointerId);
    if (travelled.current < 8 && onItemTap) {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-train-index]");
      if (hit) onItemTap(Number(hit.dataset.trainIndex));
    }
  }, [onItemTap]);

  return (
    <div
      ref={container}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => { dragging.current = false; }}
      className={cn("relative", draggable && "cursor-grab active:cursor-grabbing", className)}
      style={{ touchAction: "pan-y" }}
    >
      <div ref={stage} className="relative" style={{ contain: "layout style" }}>
        <svg viewBox={viewBox} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {track && <path d={path} fill="none" className="train__track" pathLength={1} />}
        </svg>
        {items.map((it) => (
          <Carriage
            key={it.key}
            baseOffset={baseOffset}
            position={it.itemIndex * slot}
            loop={loop}
            path={path}
            rotate={rotate}
            hidden={it.hidden}
            childIndex={it.childIndex}
            onHover={(h) => (hovered.current = h)}
          >
            {it.child}
          </Carriage>
        ))}
      </div>
    </div>
  );
}

function Carriage({
  children, baseOffset, position, loop, path, rotate, hidden, childIndex, onHover,
}: {
  children: React.ReactNode;
  baseOffset: MotionValue<number>;
  position: number;
  /** length of one lap in % of the track (100 = the whole train fits on the track) */
  loop: number;
  path: string;
  rotate: "auto" | "upright";
  hidden: boolean;
  childIndex: number;
  onHover: (h: boolean) => void;
}) {
  const distance = useTransform(baseOffset, (v) => wrap(0, loop, v + position));
  const offsetDistance = useTransform(distance, (d) => `${Math.min(d, 100)}%`);
  // carriages further along the track sit on top, like the original
  const zIndex = useTransform(distance, (d) => 1 + Math.floor(Math.min(d, 100) / 10));
  // past the end of the visible track = waiting off-screen; fade at both ends
  const opacity = useTransform(distance, (d) => (loop <= 100 ? 1 : d > 100 ? 0 : Math.min(1, d / 2, (100 - d) / 2)));
  const visibility = useTransform(distance, (d) => (d > 100 ? "hidden" : "visible"));
  return (
    <motion.div
      className="absolute left-0 top-0"
      data-train-index={childIndex}
      style={{
        offsetPath: `path('${path}')`,
        offsetDistance,
        offsetRotate: rotate === "auto" ? "auto" : "0deg",
        zIndex,
        opacity,
        visibility,
        willChange: "offset-distance",
      }}
      aria-hidden={hidden || undefined}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      {children}
    </motion.div>
  );
}