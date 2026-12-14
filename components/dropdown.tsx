"use client";

// The app's one dropdown. Replaces the stock <Select>: options can carry an
// icon, a status dot and a second line of detail, and anything longer than a
// handful gets a search box. Built on the popover and cmdk already installed.

import * as React from "react";
import { Command as Cmd } from "cmdk";
import { ChevronsUpDownIcon, SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { toneBar, type Tone } from "@/components/kit";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type Option<T extends string = string> = {
  value: T;
  label: string;
  /** Second line, and searchable. */
  description?: string;
  icon?: React.ReactNode;
  /** A coloured dot before the label. */
  dot?: Tone;
};

export function Dropdown<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Select…",
  icon,
  searchable,
  size = "default",
  align = "start",
  className,
  id,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  placeholder?: string;
  /** Leading icon on the trigger, e.g. a sort or filter glyph. */
  icon?: React.ReactNode;
  /** Defaults to on once there are more than six options. */
  searchable?: boolean;
  size?: "default" | "sm";
  align?: "start" | "center" | "end";
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState<string>(value);
  const selected = options.find((o) => o.value === value);
  const showSearch = searchable ?? options.length > 6;

  const setOpenAt = (next: boolean) => {
    if (next) setActive(value); // open on the current choice, scrolled into view
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={setOpenAt}>
      <PopoverTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpenAt(true);
          }
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors outline-none select-none",
          "hover:border-ring/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:border-ring aria-expanded:ring-3 aria-expanded:ring-ring/50",
          "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
          size === "sm" ? "h-8" : "h-9",
          className
        )}
      >
        {icon && (
          <span className="text-muted-foreground [&_svg]:size-3.5">{icon}</span>
        )}
        {selected ? (
          <Face option={selected} className="flex-1" />
        ) : (
          <span className="flex-1 truncate text-muted-foreground">
            {placeholder}
          </span>
        )}
        <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent
        align={align}
        className="w-max max-w-80 min-w-(--anchor-width) gap-0 p-0"
      >
        <Cmd value={active} onValueChange={setActive} className="flex flex-col">
          <div className={cn("relative border-b", !showSearch && "sr-only")}>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Cmd.Input
              placeholder="Search…"
              aria-label="Search options"
              className="h-10 w-full bg-transparent pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Cmd.List className="max-h-64 overflow-y-auto overscroll-contain p-1">
            <Cmd.Empty className="py-6 text-center text-sm text-muted-foreground">
              Nothing matches.
            </Cmd.Empty>
            {options.map((o) => (
              <Cmd.Item
                key={o.value}
                value={o.value}
                keywords={[o.label, o.description ?? ""]}
                data-checked={o.value === value || undefined}
                onSelect={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[checked]:font-medium"
              >
                <Face option={o} withDescription className="flex-1" />
                <span
                  aria-hidden
                  className={cn(
                    "size-1.5 shrink-0 rounded-full bg-primary opacity-0",
                    o.value === value && "opacity-100"
                  )}
                />
              </Cmd.Item>
            ))}
          </Cmd.List>
        </Cmd>
      </PopoverContent>
    </Popover>
  );
}

function Face({
  option,
  withDescription,
  className,
}: {
  option: Option;
  withDescription?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      {option.dot && (
        <span
          className={cn("size-2 shrink-0 rounded-full", toneBar[option.dot])}
        />
      )}
      {option.icon && (
        <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
          {option.icon}
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{option.label}</span>
        {withDescription && option.description && (
          <span className="truncate text-xs text-muted-foreground">
            {option.description}
          </span>
        )}
      </span>
    </span>
  );
}
