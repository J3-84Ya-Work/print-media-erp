"use client";

// Showpiece parts of the control tower: the capacity ring, count-up figures,
// the machine floor map and the fullscreen "Present" toggle. Plain SVG and CSS
// transitions — no chart library — and every figure is read from the store.

import * as React from "react";
import Link from "next/link";
import { MaximizeIcon, MinimizeIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toneBar } from "@/components/kit";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from zero to `value` once on mount, then follows any later change. */
export function CountUp({
  value,
  format = (n) => String(Math.round(n)),
  ms = 1100,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  ms?: number;
  className?: string;
}) {
  const [shown, setShown] = React.useState(0);
  const from = React.useRef(0);

  React.useEffect(() => {
    if (reducedMotion()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const origin = from.current;
    let raf = requestAnimationFrame(function tick(now) {
      const t = Math.min((now - start) / ms, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const n = origin + (value - origin) * eased;
      setShown(n);
      from.current = n;
      if (t < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);

  return <span className={cn("tabular", className)}>{format(shown)}</span>;
}

/** Progress ring with a notch at the target. Draws itself in on mount. */
export function Ring({
  value,
  target,
  size = 232,
  children,
}: {
  value: number; // 0–100
  target?: number; // 0–100
  size?: number;
  children?: React.ReactNode;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const [drawn, setDrawn] = React.useState(0);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(value));
    return () => cancelAnimationFrame(id);
  }, [value]);

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--run)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(drawn, 100) / 100)}
          style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
        {target !== undefined && (
          <line
            x1="60"
            y1="3"
            x2="60"
            y2="13"
            stroke="var(--setup)"
            strokeWidth="2.5"
            strokeLinecap="round"
            transform={`rotate(${target * 3.6} 60 60)`}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Fullscreen toggle — the one-click way to put the dashboard on a projector. */
export function PresentButton() {
  const [full, setFull] = React.useState(false);
  React.useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen().catch(() => {})
      }
    >
      {full ? <MinimizeIcon /> : <MaximizeIcon />}
      {full ? "Exit" : "Present"}
    </Button>
  );
}

export type FloorMachine = {
  id: string;
  name: string;
  group: string;
  load: number; // 0–100
  unbilled: number; // dollars of idle capacity today
};

/** One press on the floor map: fills from the bottom to its booked share. */
export function FloorTile({ m, index }: { m: FloorMachine; index: number }) {
  const state = m.load < 30 ? "idle" : m.load < 60 ? "setup" : "run";
  const label = { idle: "Idle", setup: "Light load", run: "Running" }[state];
  const [filled, setFilled] = React.useState(0);
  React.useEffect(() => {
    const id = setTimeout(() => setFilled(m.load), 120 + index * 70);
    return () => clearTimeout(id);
  }, [m.load, index]);

  return (
    <Link
      href="/planner"
      className="group/tile relative flex min-h-32 flex-col justify-between overflow-hidden rounded-xl border bg-card p-3.5 transition-all outline-none hover:-translate-y-0.5 hover:shadow-(--shadow-pop) focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-0 opacity-[0.16] transition-[height] duration-[1400ms] ease-out",
          toneBar[state]
        )}
        style={{ height: `${filled}%` }}
      />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium">{m.name}</div>
          <div className="truncate text-xs text-muted-foreground">{m.group}</div>
        </div>
        <span className="relative mt-1 grid size-2.5 shrink-0 place-items-center">
          {state === "run" && (
            <span className={cn("absolute size-full animate-ping rounded-full opacity-60", toneBar[state])} />
          )}
          <span className={cn("size-2 rounded-full", toneBar[state])} />
        </span>
      </div>
      <div className="relative flex items-end justify-between">
        <span className="display tabular text-3xl leading-none">
          {Math.round(m.load)}
          <span className="text-base text-muted-foreground">%</span>
        </span>
        <span className="text-right text-xs text-muted-foreground">
          {label}
          {state === "idle" && (
            <span className="block font-medium text-idle">
              ${Math.round(m.unbilled).toLocaleString("en-US")} unbilled
            </span>
          )}
        </span>
      </div>
    </Link>
  );
}
