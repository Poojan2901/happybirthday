"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

/** Fire from anywhere: whisper("a hidden note") */
export const whisper = (text: string) =>
  window.dispatchEvent(new CustomEvent<string>("kira:whisper", { detail: text }));

export function Toast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const on = (e: Event) => {
      clearTimeout(timer.current);
      setMsg((e as CustomEvent<string>).detail);
      timer.current = setTimeout(() => setMsg(null), 4200);
    };
    window.addEventListener("kira:whisper", on);
    return () => { window.removeEventListener("kira:whisper", on); clearTimeout(timer.current); };
  }, []);

  return (
    <div aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg}
            className="toast"
            initial={{ opacity: 0, y: 24, rotate: -3, x: "-50%" }}
            animate={{ opacity: 1, y: 0, rotate: -1, x: "-50%" }}
            exit={{ opacity: 0, y: 12, x: "-50%" }}
            transition={{ type: "spring", damping: 18, stiffness: 220 }}
            onClick={() => setMsg(null)}
          >
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A tiny ✦ hidden in a chapter. Tapping it reveals a note. */
export function Secret({ note, style, label = "A hidden note" }: { note: string; style?: React.CSSProperties; label?: string }) {
  return (
    <button className="secret" style={style} aria-label={label} onClick={() => whisper(note)}>
      ✦
    </button>
  );
}
