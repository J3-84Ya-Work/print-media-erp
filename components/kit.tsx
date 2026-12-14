"use client";

// Small presentational pieces shared by every screen. Kept in one file so the
// visual language (KPI, meter, state chip, section card) stays consistent.

import * as React from "react";
import { ChevronRightIcon, InboxIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type Tone = "run" | "setup" | "idle" | "press" | "primary" | "muted";

export const toneChip: Record<Tone, string> = {
  run: "bg-run-soft text-run border-run/30",
  setup: "bg-setup-soft text-setup border-setup/30",
  idle: "bg-idle-soft text-idle border-idle/30",
  press: "bg-press-soft text-press border-press/30",
  primary: "bg-accent text-accent-foreground border-primary/30",
  muted: "bg-muted text-muted-foreground border-border",
};

export const toneBar: Record<Tone, string> = {
  run: "bg-run",
  setup: "bg-setup",
  idle: "bg-idle",
  press: "bg-press",
  primary: "bg-primary",
  muted: "bg-muted-foreground",
};

export function StatusChip({
  tone = "muted",
  dot = false,
  className,
  children,
}: {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneChip[tone],
        className
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** A labelled bar. Used for utilisation, yield, share-of-value, everywhere. */
export function Meter({
  label,
  value,
  display,
  tone = "primary",
  labelWidth = "w-36",
}: {
  label?: string;
  value: number; // 0–100
  display?: string;
  tone?: Tone;
  labelWidth?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      {label && (
        <span
          className={cn("truncate text-[13px] text-muted-foreground", labelWidth)}
          title={label}
        >
          {label}
        </span>
      )}
      <div className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", toneBar[tone])}
          style={{ width: `${Math.max(0, Math.min(value, 100))}%` }}
        />
      </div>
      <span className="tabular w-12 shrink-0 text-right text-xs text-muted-foreground">
        {display ?? `${Math.round(value)}%`}
      </span>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone,
  bar,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: Tone;
  bar?: number;
}) {
  return (
    <Card className="gap-0 py-4 transition-shadow hover:shadow-md">
      <CardContent className="flex flex-col gap-1.5 px-4">
        <span className="eyebrow">{label}</span>
        <span
          className={cn(
            "display tabular text-3xl leading-none",
            tone === "idle" && "text-idle",
            tone === "run" && "text-run",
            tone === "setup" && "text-setup"
          )}
        >
          {value}
        </span>
        {hint && (
          <span className="text-xs text-muted-foreground">{hint}</span>
        )}
        {bar !== undefined && (
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full", toneBar[tone ?? "primary"])}
              style={{ width: `${Math.max(0, Math.min(bar, 100))}%` }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function PageHeader({
  title,
  lede,
  actions,
}: {
  title: string;
  lede: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="display text-[26px] leading-tight font-semibold">
          {title}
        </h1>
        <p className="mt-1 max-w-[72ch] text-sm text-muted-foreground">{lede}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  count,
  children,
  footer,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  count?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <Card className={cn("gap-0 overflow-hidden py-0", className)}>
      <CardHeader className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-muted/25 px-4 py-3 [.border-b]:pb-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-[13.5px] font-semibold">
            {title}
            {count !== undefined && (
              <span className="tabular rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                {count}
              </span>
            )}
          </CardTitle>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </CardHeader>
      <CardContent className={cn("px-4 py-4", bodyClassName)}>
        {children}
      </CardContent>
      {footer && (
        <div className="border-t bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
          {footer}
        </div>
      )}
    </Card>
  );
}

/** Note strip — the "so what" line under a chart or table. */
export function Note({
  tone = "primary",
  children,
}: {
  tone?: "primary" | "setup" | "idle";
  children: React.ReactNode;
}) {
  const map = {
    primary: "border-l-primary bg-accent/60",
    setup: "border-l-setup bg-setup-soft/60",
    idle: "border-l-idle bg-idle-soft/60",
  } as const;
  return (
    <div
      className={cn(
        "rounded-r-md border-l-[3px] px-3 py-2 text-[13px] leading-relaxed",
        map[tone]
      )}
    >
      {children}
    </div>
  );
}

export function KeyValue({
  label,
  value,
  tone,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: "idle" | "run";
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-dashed py-1.5 text-[13px] last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "tabular font-semibold",
          tone === "idle" && "text-idle",
          tone === "run" && "text-run"
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Timeline({
  steps,
}: {
  steps: { title: string; meta?: string; state: "done" | "now" | "todo" }[];
}) {
  return (
    <div className="flex flex-col">
      {steps.map((s, i) => (
        <div key={s.title} className="flex gap-3">
          <div className="flex w-4 shrink-0 flex-col items-center">
            <span
              className={cn(
                "mt-1 size-2.5 rounded-full border-2",
                s.state === "done" && "border-run bg-run",
                s.state === "now" && "border-primary bg-primary ring-4 ring-accent",
                s.state === "todo" && "border-border bg-background"
              )}
            />
            {i < steps.length - 1 && (
              <span
                className={cn(
                  "w-0.5 flex-1",
                  s.state === "done" ? "bg-run" : "bg-border"
                )}
              />
            )}
          </div>
          <div className="pb-4">
            <div className="text-[13px] font-medium">{s.title}</div>
            {s.meta && (
              <div className="text-xs text-muted-foreground">{s.meta}</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Horizontal scroll container — wide tables never push the page sideways. */
export function Scroller({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("-mx-4 overflow-x-auto px-4", className)}>{children}</div>
  );
}

/**
 * Makes a table row open its record: pointer, keyboard, and a selected state
 * while the drawer is showing it.
 */
export function rowProps(open: () => void, selected = false) {
  // Click anywhere on the row for convenience; the keyboard path is the
  // dedicated open button in the last cell, so the row is not itself a control
  // wrapping other controls.
  return {
    onClick: open,
    "data-selected": selected || undefined,
    className: cn(
      "group/row cursor-pointer scroll-mt-24 transition-colors",
      "data-selected:bg-accent/60"
    ),
  };
}

/** Wrap controls inside a clickable row so they do not also open the drawer. */
export function StopClick({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex justify-end gap-1", className)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  );
}

/**
 * The "there is more behind this row" affordance, and the keyboard route into
 * the record drawer.
 */
export function RowChevron({
  onOpen,
  label,
}: {
  onOpen: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Open ${label}`}
      onClick={onOpen}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground/50 transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none group-hover/row:text-muted-foreground"
    >
      <ChevronRightIcon className="size-4 transition group-hover/row:translate-x-0.5" />
    </button>
  );
}

export function EmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        <div className="flex flex-col items-center gap-1 py-12 text-center">
          <InboxIcon className="size-5 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">{children}</p>
        </div>
      </td>
    </tr>
  );
}
