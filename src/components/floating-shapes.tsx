"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

function Cloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden>
      <path
        d="M30 52h64a22 22 0 0 0 0-44 26 26 0 0 0-48-2A20 20 0 0 0 30 52Z"
        fill="white"
        stroke="#DCEFFF"
        strokeWidth="3"
      />
    </svg>
  );
}

function Star({ className, color = "#FF9F1C" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.5l2.7 6 6.5.6-4.9 4.3 1.5 6.4L12 16.5l-5.8 3.3 1.5-6.4-4.9-4.3 6.5-.6z"
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const items = [
  { el: <Cloud className="w-32" />, pos: "left-[4%] top-[14%]", dur: 9, dy: 14 },
  { el: <Cloud className="w-24 opacity-80" />, pos: "right-[6%] top-[8%]", dur: 11, dy: 10 },
  { el: <Star className="size-7" />, pos: "left-[46%] top-[10%]", dur: 6, dy: 10, rotate: 20 },
  { el: <Star className="size-5" color="#2EC4B6" />, pos: "left-[8%] bottom-[18%]", dur: 7, dy: 12, rotate: -25 },
  { el: <Star className="size-6" color="#FF6B8B" />, pos: "right-[42%] bottom-[8%]", dur: 8, dy: 9, rotate: 30 },
  { el: <span className="block size-4 rounded-full bg-sky/60" />, pos: "right-[10%] bottom-[30%]", dur: 5, dy: 16 },
  { el: <span className="block size-3 rounded-full bg-sun/70" />, pos: "left-[30%] bottom-[6%]", dur: 6, dy: 12 },
];

/** Suzib yuruvchi dekorativ shakllar: bulutlar va yulduzchalar */
export function FloatingShapes({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {items.map((item, i) => (
        <motion.div
          key={i}
          className={cn("absolute", item.pos)}
          animate={reduce ? undefined : { y: [0, -item.dy, 0], rotate: item.rotate ? [0, item.rotate, 0] : 0 }}
          transition={{ duration: item.dur, repeat: Infinity, ease: "easeInOut" }}
        >
          {item.el}
        </motion.div>
      ))}
    </div>
  );
}
