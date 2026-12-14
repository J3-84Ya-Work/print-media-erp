"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BotIcon,
  BoxesIcon,
  CalendarRangeIcon,
  ClipboardListIcon,
  FileTextIcon,
  GaugeIcon,
  InboxIcon,
  ReceiptTextIcon,
  RocketIcon,
  SmartphoneIcon,
  TruckIcon,
  UsersIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useStore } from "@/lib/store";

export const nav = [
  {
    label: "Demand",
    items: [
      { href: "/", title: "Control tower", icon: GaugeIcon },
      { href: "/inquiries", title: "Inquiries", icon: InboxIcon },
      { href: "/estimating", title: "Estimating", icon: ClipboardListIcon },
      { href: "/quotations", title: "Quotations", icon: FileTextIcon },
    ],
  },
  {
    label: "Fulfilment",
    items: [
      { href: "/orders", title: "Orders & payments", icon: ReceiptTextIcon },
      { href: "/planner", title: "Production planner", icon: CalendarRangeIcon },
      { href: "/inventory", title: "Stores & purchase", icon: BoxesIcon },
      { href: "/dispatch", title: "Dispatch & install", icon: TruckIcon },
    ],
  },
  {
    label: "Leverage",
    items: [
      { href: "/portal", title: "Client portal", icon: SmartphoneIcon },
      { href: "/people", title: "People & quality", icon: UsersIcon },
      { href: "/automation", title: "AI & automation", icon: BotIcon },
      { href: "/rollout", title: "Rollout & scope", icon: RocketIcon },
    ],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { inquiries, quotes, orders, automations } = useStore();

  const counts: Record<string, number> = {
    "/inquiries": inquiries.filter((i) => i.status !== "Lost").length,
    "/quotations": quotes.filter(
      (q) => q.status === "Sent" || q.status === "Draft"
    ).length,
    "/orders": orders.filter((o) => o.stage !== "Dispatched").length,
    "/automation": automations.filter((a) => a.on).length,
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <div className="display relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary text-[17px] font-semibold text-primary-foreground">
            C
            <span className="cmyk-bar absolute inset-x-0 bottom-0 h-[3px]" aria-hidden />
          </div>
          <div className="grid min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="display truncate text-[15px] font-semibold">
              Northstar Print & Media
            </span>
            <span className="eyebrow truncate">Print ERP · Port City</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {nav.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={active}
                        tooltip={item.title}
                        render={
                          <Link href={item.href}>
                            <item.icon />
                            <span>{item.title}</span>
                          </Link>
                        }
                      />
                      {counts[item.href] !== undefined && (
                        <SidebarMenuBadge>
                          {counts[item.href]}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <p className="px-2 pb-1 text-[11px] leading-relaxed text-muted-foreground group-data-[collapsible=icon]:hidden">
          Prototype for the Atlas group review. Sample data, live interactions.
        </p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
