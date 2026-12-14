"use client";

// The app's one list. Stacked records — alerts, channels, steps, notes — all
// read the same: an optional icon or status dot, a title, a line of detail,
// and something on the right. Becomes a link or a button when given an
// `href` or `onClick`, so lists and navigation share one look.

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { toneBar, toneChip, type Tone } from "@/components/kit";
import { Checkbox } from "@/components/ui/checkbox";

export function List({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ul
      role="list"
      className={cn(
        "flex flex-col divide-y overflow-hidden rounded-xl border bg-card",
        className
      )}
    >
      {children}
    </ul>
  );
}

export function ListItem({
  icon,
  dot,
  tone = "muted",
  title,
  description,
  trailing,
  href,
  onClick,
  checked,
  onCheckedChange,
  active,
  className,
}: {
  /** Leading glyph, set in a tinted tile. */
  icon?: React.ReactNode;
  /** Leading status dot — use instead of an icon for a lighter touch. */
  dot?: Tone;
  tone?: Tone;
  title: React.ReactNode;
  description?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  /** Makes the whole row a checkbox: tick state lives with the caller. */
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  active?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {onCheckedChange && (
        <Checkbox
          checked={!!checked}
          onCheckedChange={onCheckedChange}
          className="mt-0.5"
        />
      )}
      {icon && (
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg border [&_svg]:size-4",
            toneChip[tone]
          )}
        >
          {icon}
        </span>
      )}
      {dot && (
        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", toneBar[dot])} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div
          className={cn(
            "text-[13px] font-medium",
            onCheckedChange && !checked && "font-normal text-muted-foreground"
          )}
        >
          {title}
        </div>
        {description && (
          <div className="text-[13px] leading-relaxed text-muted-foreground">
            {description}
          </div>
        )}
      </div>
    </>
  );
  const row =
    "flex min-w-0 flex-1 items-start gap-3 px-3.5 py-3 text-left outline-none focus-visible:bg-muted";
  const interactive = href || onClick || onCheckedChange;

  return (
    <li
      data-active={active || undefined}
      className={cn(
        "group/list flex items-start transition-colors data-active:bg-accent/60",
        interactive && "hover:bg-muted/60",
        className
      )}
    >
      {href ? (
        <Link href={href} className={row}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={row}>
          {body}
        </button>
      ) : onCheckedChange ? (
        <label className={cn(row, "cursor-pointer")}>{body}</label>
      ) : (
        <div className={row}>{body}</div>
      )}
      {trailing && (
        <div className="flex shrink-0 items-center gap-1 self-center pr-2.5">
          {trailing}
        </div>
      )}
    </li>
  );
}
