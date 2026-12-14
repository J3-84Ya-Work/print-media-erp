"use client";

// The one popup shell. Record views (an inquiry, an order, a stock line) and
// data-entry forms (new inquiry, goods receipt, payment) all open centred over
// the page in this — never in a side panel — so the job you are working on
// stays in view behind the scrim and the whole app feels like one surface.
//
// Pass `onSubmit` and the body + footer become a <form>: Enter submits, the
// first footer button is the submit button, and clicking the scrim no longer
// throws away what was typed.

import * as React from "react";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const widths = {
  sm: "sm:max-w-md",
  md: "sm:max-w-xl",
  lg: "sm:max-w-3xl",
} as const;

export function Modal({
  open,
  onOpenChange,
  eyebrow,
  title,
  subtitle,
  status,
  size = "lg",
  children,
  actions,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  status?: React.ReactNode;
  size?: keyof typeof widths;
  children: React.ReactNode;
  /** Footer buttons. Write the primary action first — it lands on the right. */
  actions?: React.ReactNode;
  onSubmit?: () => void;
}) {
  const Body = onSubmit ? "form" : "div";
  // A record view should not put a focus ring on the close button the moment
  // it opens; a form should land on its first field (autoFocus), so leave it.
  const popup = React.useRef<HTMLDivElement>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      disablePointerDismissal={!!onSubmit}
    >
      <DialogContent
        ref={popup}
        initialFocus={onSubmit ? undefined : popup}
        showCloseButton={false}
        className={cn(
          "flex max-h-[min(92dvh,52rem)] flex-col gap-0 overflow-hidden p-0",
          widths[size]
        )}
      >
        <div className="cmyk-bar h-1 shrink-0" aria-hidden />

        <header className="flex shrink-0 items-start gap-4 border-b px-6 py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {eyebrow && (
              <span className="font-mono text-xs text-muted-foreground">
                {eyebrow}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle className="display text-xl leading-tight">
                {title}
              </DialogTitle>
              {status}
            </div>
            {subtitle && (
              <DialogDescription className="text-[13px] leading-relaxed">
                {subtitle}
              </DialogDescription>
            )}
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="-mt-1 -mr-2 text-muted-foreground"
              />
            }
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogClose>
        </header>

        <Body
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={
            onSubmit
              ? (e: React.FormEvent) => {
                  e.preventDefault();
                  onSubmit();
                }
              : undefined
          }
        >
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
            {children}
          </div>
          {actions && (
            <footer className="flex shrink-0 flex-row-reverse flex-wrap justify-start gap-2 border-t bg-muted/40 px-6 py-3.5">
              {actions}
            </footer>
          )}
        </Body>
      </DialogContent>
    </Dialog>
  );
}

/** A labelled form control with optional hint and inline error. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** A titled block inside a modal. */
export function DetailSection({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex shrink-0 flex-col gap-2.5", className)}>
      <div className="flex items-center gap-2">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** Fact grid — the fastest thing to scan in a record. Four across when it fits. */
export function DetailFacts({
  items,
}: {
  items: { label: string; value: React.ReactNode; wide?: boolean }[];
}) {
  return (
    <dl
      className={cn(
        "grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border",
        items.length % 4 === 0 && "sm:grid-cols-4"
      )}
    >
      {items.map((f) => (
        <div
          key={f.label}
          className={cn(
            "flex flex-col gap-0.5 bg-card px-3.5 py-3",
            f.wide && "col-span-2"
          )}
        >
          <dt className="text-xs text-muted-foreground">{f.label}</dt>
          <dd className="tabular text-[13px] font-medium">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
