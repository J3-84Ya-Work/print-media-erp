"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRightIcon, XIcon } from "lucide-react";

import {
  CountUp,
  FloorTile,
  PresentButton,
  Ring,
} from "@/components/dashboard";
import {
  KeyValue,
  Meter,
  Note,
  Panel,
  StatusChip,
  toneBar,
} from "@/components/kit";
import { Dropdown } from "@/components/dropdown";
import { List, ListItem } from "@/components/list";
import { Button } from "@/components/ui/button";
import { machines, money, TODAY } from "@/lib/data";
import { useStore } from "@/lib/store";

const PERIODS = [
  { id: "7", label: "Last 7 days", factor: 1 },
  { id: "30", label: "Last 30 days", factor: 4.1 },
  { id: "90", label: "Last quarter", factor: 12.4 },
];

const seedAlerts = [
  {
    id: "AL1",
    tone: "idle" as const,
    title: "CNC router idle for 3 days",
    body: "Two acrylic signage jobs are queued behind approvals. Chase Atlas Facilities to release PO #Atlas-2291.",
    href: "/planner",
  },
  {
    id: "AL2",
    tone: "setup" as const,
    title: "Quote Q-1183 ages out today",
    body: "Riverline Breweries — 4,000 branded mugs, $22,000. No reply since Sunday. The follow-up is drafted.",
    href: "/quotations",
  },
  {
    id: "AL3",
    tone: "primary" as const,
    title: "Balance unpaid, job ready to leave",
    body: "Unity Bank — 60 pull-up banners. Half received; the balance is due before the truck moves.",
    href: "/dispatch",
  },
  {
    id: "AL4",
    tone: "idle" as const,
    title: "3M vinyl below reorder level",
    body: "14 rolls left against 19 committed, 21-day lead time from Guangzhou.",
    href: "/inventory",
  },
  {
    id: "AL5",
    tone: "setup" as const,
    title: "Rework on the DTF line is climbing",
    body: "First-pass yield 86% against a 95% target. Cost of rework: $1,830.",
    href: "/people",
  },
];

export default function ControlTower() {
  const {
    inquiries,
    quotes,
    orders,
    utilisation,
    idleHours,
    bookedHours,
    availableHours,
  } = useStore();
  const [period, setPeriod] = React.useState("7");
  const [dismissed, setDismissed] = React.useState<string[]>([]);

  const factor = PERIODS.find((p) => p.id === period)!.factor;
  const capacity = availableHours > 0 ? (bookedHours / availableHours) * 100 : 0;

  const openInquiries = inquiries.filter(
    (i) => i.status !== "Lost" && i.status !== "Approved"
  );
  const openQuotes = quotes.filter(
    (q) => q.status === "Sent" || q.status === "Draft"
  );
  const approved = quotes.filter((q) => q.status === "Approved");
  const onFloor = orders.filter(
    (o) => o.stage !== "Dispatched" && o.stage !== "Ready"
  );
  const ready = orders.filter((o) => o.stage === "Ready");
  const dispatched = orders.filter((o) => o.stage === "Dispatched");

  const sum = (list: { value: number }[]) =>
    list.reduce((s, x) => s + x.value, 0);

  const revenue = dispatched.reduce((s, o) => s + o.paid, 0) * factor;
  const outstanding = orders.reduce((s, o) => s + (o.value - o.paid), 0);
  const idleValue = idleHours * 52.5; // blended standard rate across the floor

  const pipeline = [
    { label: "Inquiries", n: openInquiries.length, v: sum(openInquiries) },
    { label: "Quoted", n: openQuotes.length, v: sum(openQuotes) },
    { label: "Approved", n: approved.length, v: sum(approved) },
    { label: "On the floor", n: onFloor.length, v: sum(onFloor) },
    { label: "Ready to dispatch", n: ready.length, v: sum(ready) },
    { label: "Dispatched", n: dispatched.length, v: sum(dispatched) },
  ];

  const alerts = seedAlerts.filter((a) => !dismissed.includes(a.id));

  const sourceSplit = (["Group", "Corporate", "Referral"] as const).map((s) => {
    const list = inquiries.filter((i) => i.source === s);
    const total = sum(inquiries) || 1;
    return { source: s, pct: (sum(list) / total) * 100, value: sum(list) };
  });

  const idleMachines = machines.filter((m) => (utilisation[m.id] ?? 0) < 0.3);

  const stageTone = ["primary", "press", "setup", "run", "run", "muted"] as const;
  const maxStage = Math.max(...pipeline.map((p) => p.v), 1);
  const floor = machines.map((m) => ({
    id: m.id,
    name: m.name,
    group: m.group,
    load: (utilisation[m.id] ?? 0) * 100,
    unbilled: m.shiftHours * (1 - (utilisation[m.id] ?? 0)) * m.ratePerHour,
  }));

  return (
    <>
      <section className="dark relative isolate overflow-hidden rounded-3xl border border-white/10 bg-background text-foreground shadow-(--shadow-modal)">
        <div className="cmyk-bar h-1" aria-hidden />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(60% 80% at 8% 0%, oklch(0.55 0.1 213 / 0.35), transparent 60%), radial-gradient(50% 70% at 100% 100%, oklch(0.5 0.17 342 / 0.22), transparent 60%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 [background-image:linear-gradient(to_right,oklch(1_0_0/0.05)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0/0.05)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_at_30%_0%,black,transparent_75%)]"
        />

        <div className="flex flex-col gap-8 p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-run">
                <span className="relative grid size-2 place-items-center">
                  <span className="absolute size-full animate-ping rounded-full bg-run opacity-60" />
                  <span className="size-2 rounded-full bg-run" />
                </span>
                Live floor view
              </div>
              <h1 className="display mt-1.5 text-3xl leading-tight">
                Control tower
              </h1>
              <p className="mt-1 max-w-[56ch] text-sm text-muted-foreground">
                Group jobs, corporate jobs and referrals, inquiry to
                installation — built around one number: how much of the press
                capacity is actually earning.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Dropdown
                value={period}
                onChange={setPeriod}
                options={PERIODS.map((p) => ({ value: p.id, label: p.label }))}
                aria-label="Period"
                className="w-44"
              />
              <PresentButton />
            </div>
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-[auto_1fr] lg:gap-12">
            <div className="flex flex-col items-center gap-3">
              <Ring value={capacity} target={85}>
                <div>
                  <CountUp
                    value={capacity}
                    format={(n) => `${Math.round(n)}%`}
                    className="display text-6xl leading-none"
                  />
                  <div className="mt-1.5 text-xs text-muted-foreground">
                    of press hours earning
                  </div>
                </div>
              </Ring>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="h-0.5 w-3 rounded-full bg-setup" />
                85% target ·{" "}
                <b className="font-medium text-foreground">
                  {Math.max(Math.round(85 - capacity), 0)} points to go
                </b>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-6">
              <div>
                <div className="text-sm text-muted-foreground">
                  Standing idle today
                </div>
                <CountUp
                  value={idleValue}
                  format={money}
                  className="display block text-5xl leading-tight text-idle md:text-6xl"
                />
                <p className="mt-1 max-w-[52ch] text-sm text-muted-foreground">
                  of billable press time — {idleHours.toFixed(0)} machine hours
                  across {idleMachines.length} presses carrying fixed cost
                  without earning.{" "}
                  <Link
                    href="/planner"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    Fill them <ArrowRightIcon className="size-3" />
                  </Link>
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Live quotations",
                    v: sum(openQuotes),
                    hint: `${openQuotes.length} open · ${quotes.filter((q) => q.status === "Sent").length} awaiting the client`,
                    tone: "text-setup",
                  },
                  {
                    label: "Revenue collected",
                    v: revenue,
                    hint: PERIODS.find((p) => p.id === period)!.label,
                    tone: "text-run",
                  },
                  {
                    label: "Still to collect",
                    v: outstanding,
                    hint: "Against the live order book",
                    tone: "text-foreground",
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
                  >
                    <div className="text-xs text-muted-foreground">{k.label}</div>
                    <CountUp
                      value={k.v}
                      format={money}
                      className={`display mt-1 block text-2xl leading-none ${k.tone}`}
                    />
                    <div className="mt-2 text-xs text-muted-foreground">
                      {k.hint}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {pipeline.map((st, i) => (
                <div key={st.label} className="flex flex-col gap-1.5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${toneBar[stageTone[i]]}`}
                      style={{ width: `${Math.max((st.v / maxStage) * 100, 8)}%` }}
                    />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <CountUp value={st.n} className="display text-2xl leading-none" />
                    <span className="text-[13px]">{st.label}</span>
                  </div>
                  <div className="tabular text-xs text-muted-foreground">
                    {money(st.v)}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              <span>
                Inquiry → order:{" "}
                <b className="text-foreground">
                  {Math.round((approved.length / Math.max(inquiries.length, 1)) * 100)}%
                </b>
              </span>
              <span>
                Quote turnaround: <b className="text-foreground">6h 20m</b>
              </span>
              <span>
                Average order:{" "}
                <b className="text-foreground">
                  {money(sum(orders) / Math.max(orders.length, 1))}
                </b>
              </span>
            </div>
          </div>
        </div>
      </section>

      <Panel
        title="Live floor"
        count={floor.length}
        description="Booked hours against the 12-hour shift — open any press in the planner"
        footer={
          <span className="flex flex-wrap items-center gap-3">
            <StatusChip tone="run" dot>Running</StatusChip>
            <StatusChip tone="setup" dot>Light load</StatusChip>
            <StatusChip tone="idle" dot>Under 30% — earning nothing</StatusChip>
          </span>
        }
      >
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(170px,1fr))]">
          {floor.map((m, i) => (
            <FloorTile key={m.id} m={m} index={i} />
          ))}
        </div>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel
          title="Needs a decision today"
          description="Ranked by money at risk"
          actions={
            dismissed.length > 0 ? (
              <Button variant="ghost" size="xs" onClick={() => setDismissed([])}>
                Restore {dismissed.length}
              </Button>
            ) : null
          }
        >
          {alerts.length > 0 ? (
            <List>
              {alerts.map((a) => (
                <ListItem
                  key={a.id}
                  dot={a.tone}
                  href={a.href}
                  title={a.title}
                  description={a.body}
                  trailing={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Dismiss: ${a.title}`}
                      onClick={() => setDismissed((d) => [...d, a.id])}
                    >
                      <XIcon />
                    </Button>
                  }
                />
              ))}
            </List>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nothing outstanding. The floor is clear.
            </p>
          )}
        </Panel>

        <Panel title="Cash position" description="Against the live order book">
          <KeyValue
            label="Advance received, not yet produced"
            value={money(
              orders
                .filter((o) => o.stage === "Queued")
                .reduce((s, o) => s + o.paid, 0)
            )}
          />
          <KeyValue
            label="Work in progress, unbilled"
            value={money(
              orders
                .filter((o) => o.stage !== "Dispatched")
                .reduce((s, o) => s + (o.value - o.paid), 0)
            )}
          />
          <KeyValue
            label="Invoiced, awaiting payment"
            value={money(
              orders
                .filter((o) => o.stage === "Dispatched")
                .reduce((s, o) => s + (o.value - o.paid), 0)
            )}
          />
          <KeyValue
            label="Over 60 days"
            value={money(
              orders
                .filter(
                  (o) =>
                    o.invoicedOn &&
                    (TODAY.getTime() - new Date(o.invoicedOn).getTime()) /
                      86_400_000 >
                      60
                )
                .reduce((s, o) => s + (o.value - o.paid), 0)
            )}
            tone="idle"
          />
          <div className="mt-3 flex items-baseline justify-between rounded-lg border border-primary/30 bg-accent px-3 py-2.5">
            <span className="text-[13px] text-accent-foreground">
              Total outstanding
            </span>
            <b className="display tabular text-xl text-accent-foreground">
              {money(outstanding)}
            </b>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Where work comes from"
          description="Share of inquiry value"
        >
          <div className="flex flex-col gap-2.5">
            {sourceSplit.map((s, i) => (
              <Meter
                key={s.source}
                label={s.source}
                value={s.pct}
                display={money(s.value)}
                tone={i === 0 ? "primary" : i === 1 ? "press" : "setup"}
                labelWidth="w-24"
              />
            ))}
          </div>
          <div className="mt-3">
            <Note>
              Group work is billed at the standing <b>10% group discount</b>.
              Outside work carries the full rate — every point of outside share
              lifts blended margin.
            </Note>
          </div>
        </Panel>

        <Panel title="Quality & delivery" description="Rolling 30 days">
          <div className="flex flex-col gap-2.5">
            <Meter
              label="First-pass yield"
              value={89}
              tone="setup"
              labelWidth="w-32"
            />
            <Meter
              label="On-time dispatch"
              value={92}
              tone="run"
              labelWidth="w-32"
            />
            <Meter
              label="Install signed off"
              value={96}
              tone="run"
              labelWidth="w-32"
            />
            <Meter
              label="Material wastage"
              value={7.1}
              display="7.1%"
              tone="idle"
              labelWidth="w-32"
            />
          </div>
          <div className="mt-3">
            <Note tone="setup">
              Every point of yield recovered on the DTF and large-format lines is
              worth roughly <b>$2,300 a month</b> in avoided rework.
            </Note>
          </div>
        </Panel>
      </div>
    </>
  );
}
