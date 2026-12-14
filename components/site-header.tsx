"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { RotateCcwIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";

import { nav } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-provider";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { StatusChip } from "@/components/kit";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";

const flat = nav.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { reset } = useStore();
  const [open, setOpen] = React.useState(false);

  const current = flat.find((i) => i.href === pathname);
  const group = current?.group ?? "Demand";

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur">
      <SidebarTrigger />
      <Separator orientation="vertical" className="h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem className="hidden sm:block">{group}</BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:block" />
          <BreadcrumbItem>
            <BreadcrumbPage>{current?.title ?? "Control tower"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <StatusChip tone="setup" dot className="hidden md:inline-flex">
        Prototype — sample data
      </StatusChip>

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-2 text-muted-foreground"
          onClick={() => setOpen(true)}
        >
          <SearchIcon />
          <span className="hidden lg:inline">Jump to…</span>
          <kbd className="hidden rounded border bg-muted px-1 text-[10px] lg:inline">
            ⌘K
          </kbd>
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Reset demo data"
          onClick={() => {
            reset();
            toast.success("Demo data reset", {
              description: "Every screen is back to the seeded state.",
            });
          }}
        >
          <RotateCcwIcon />
        </Button>
        <ThemeToggle />
        <Avatar className="size-8">
          <AvatarFallback className="text-xs">MN</AvatarFallback>
        </Avatar>
      </div>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <Command>
          <CommandInput placeholder="Search screens…" />
          <CommandList>
            <CommandEmpty>Nothing matches.</CommandEmpty>
            {nav.map((g) => (
              <CommandGroup key={g.label} heading={g.label}>
                {g.items.map((item) => (
                  <CommandItem
                    key={item.href}
                    value={item.title}
                    onSelect={() => {
                      router.push(item.href);
                      setOpen(false);
                    }}
                  >
                    <item.icon className="size-4" />
                    {item.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </header>
  );
}
