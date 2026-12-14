"use client";

import * as React from "react";
import { toast } from "sonner";

import {
  Note,
  PageHeader,
  Panel,
  Scroller,
  StatCard,
  StatusChip,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { money } from "@/lib/data";
import { useStore } from "@/lib/store";

// Each lever is worth something only while its automation is switched on — the
// impact table below adds up whatever is live right now.
const levers = [
  {
    id: "A4",
    lever: "Capacity used",
    today: "61%",
    after: "78% from scheduling alone, before new sales",
    monthly: 21900,
  },
  {
    id: "A3",
    lever: "Quote turnaround",
    today: "1–2 days",
    after: "Under 6 hours",
    monthly: 8400,
  },
  {
    id: "A5",
    lever: "First-pass yield",
    today: "89%",
    after: "96%",
    monthly: 2900,
  },
  {
    id: "A8",
    lever: "Material wastage",
    today: "7.1%",
    after: "4.5%",
    monthly: 1700,
  },
  {
    id: "A3b",
    lever: "Under-priced jobs",
    today: "Found at year end",
    after: "Blocked at the quote",
    monthly: 3200,
  },
  {
    id: "A7",
    lever: "Overdue receivables",
    today: "Chased when someone remembers",
    after: "Chased automatically from day one",
    monthly: 0,
  },
];

export default function AutomationPage() {
  const { automations, toggleAutomation } = useStore();

  const live = automations.filter((a) => a.on);
  const phase1 = automations.filter((a) => a.phase === 1);
  const phase2 = automations.filter((a) => a.phase === 2);

  const isOn = (id: string) =>
    automations.find((a) => a.id === id.replace(/b$/, ""))?.on ?? false;

  const monthly = levers
    .filter((l) => isOn(l.id))
    .reduce((s, l) => s + l.monthly, 0);

  const row = (a: (typeof automations)[number]) => (
    <ListItem
      key={a.id}
      title={a.title}
      description={a.detail}
      trailing={
      <Switch
        checked={a.on}
        onCheckedChange={() => {
          toggleAutomation(a.id);
          toast(a.on ? `${a.title} switched off` : `${a.title} switched on`, {
            description: a.on
              ? "The work falls back to a person until you turn it on again."
              : "Running now — it will show up in the impact table below.",
          });
        }}
        aria-label={a.title}
      />
      }
    />
  );

  return (
    <>
      <PageHeader
        title="AI & automation"
        lede="An ERP records what happened. These are the pieces that act — reading inquiries, filling idle presses, chasing money, answering clients. Every one can be switched off, and none of them commit anything without a person."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Running now"
          value={live.length}
          hint={`of ${automations.length} available`}
          bar={(live.length / automations.length) * 100}
          tone="run"
        />
        <StatCard
          label="Modelled monthly effect"
          value={money(monthly)}
          hint="From the levers that are switched on"
          tone="run"
        />
        <StatCard
          label="Phase 1 live"
          value={`${phase1.filter((a) => a.on).length} / ${phase1.length}`}
          hint="The floor and the desk"
        />
        <StatCard
          label="Phase 2 armed"
          value={`${phase2.filter((a) => a.on).length} / ${phase2.length}`}
          hint="Demand generation"
          tone="setup"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Running now"
          description="Phase 1 scope — switch anything off to see what it is holding up"
          actions={
            <StatusChip tone="run" dot>
              {phase1.filter((a) => a.on).length} live
            </StatusChip>
          }
        >
          <List>{phase1.map(row)}</List>
        </Panel>

        <Panel
          title="Ready when you are"
          description="Phase 2 — demand generation"
          actions={
            <StatusChip tone="setup" dot>
              {phase2.filter((a) => a.on).length} armed
            </StatusChip>
          }
        >
          <List>{phase2.map(row)}</List>
          <div className="mt-3">
            <Note>
              Phase 2 assumes Phase 1 is live and the rate card is trusted.
              Selling harder into a floor you cannot schedule only creates late
              deliveries.
            </Note>
          </div>
        </Panel>
      </div>

      <Panel
        title="What it is worth"
        description="Modelled on a mid-size print shop — 40 production staff, 11 machine groups, 61% utilisation"
        bodyClassName="p-0"
        footer="Figures are modelled on typical shop figures, not measured. The first two weeks of the project replace every one of them with your actuals."
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lever</TableHead>
                <TableHead>Today</TableHead>
                <TableHead className="min-w-[240px]">After</TableHead>
                <TableHead className="text-right">Monthly effect</TableHead>
                <TableHead>State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {levers.map((l) => {
                const on = isOn(l.id);
                return (
                  <TableRow key={l.lever} className={on ? undefined : "opacity-55"}>
                    <TableCell className="font-medium">{l.lever}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {l.today}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {l.after}
                    </TableCell>
                    <TableCell className="tabular text-right font-medium">
                      {l.monthly > 0 ? (
                        <span className={on ? "text-run" : ""}>
                          +{money(l.monthly)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          cash, not margin
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={on ? "run" : "muted"} dot={on}>
                        {on ? "Live" : "Off"}
                      </StatusChip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>
    </>
  );
}
