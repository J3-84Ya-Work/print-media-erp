"use client";

import * as React from "react";
import { GraduationCapIcon } from "lucide-react";
import { toast } from "sonner";

import {
  DetailFacts,
  DetailSection,
  Modal,
} from "@/components/modal";
import {
  Meter,
  Note,
  PageHeader,
  Panel,
  RowChevron,
  Scroller,
  StatCard,
  StatusChip,
  StopClick,
  Timeline,
  rowProps,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Dropdown } from "@/components/dropdown";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { machineById, machines, money, reworkCauses, skillMatrix } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function People() {
  const { operators } = useStore();
  const [group, setGroup] = React.useState("all");
  const [assigned, setAssigned] = React.useState<string[]>([]);
  const [selected, setSelected] = React.useState<string | null>(null);

  const groups = ["all", ...new Set(machines.map((m) => m.group))];
  const rows = operators.filter(
    (o) => group === "all" || machineById(o.machineId)?.group === group
  );

  const avgYield =
    operators.reduce((s, o) => s + o.yield, 0) / Math.max(operators.length, 1);
  const rework = operators.reduce((s, o) => s + o.reworkCost, 0);
  const worst = [...operators].sort((a, b) => b.reworkCost - a.reworkCost)[0];
  const certifiedPct =
    (skillMatrix.reduce((s, r) => s + r.certified, 0) /
      skillMatrix.reduce((s, r) => s + r.needed, 0)) *
    100;

  return (
    <>
      <PageHeader
        title="People & quality"
        lede="Output is running at 85–90% where it should be near 100%. This screen shows where the gap actually is — by person, by machine, by job — so training goes where it changes something."
        actions={
          <Dropdown
            value={group}
            onChange={setGroup}
            options={groups.map((g) => ({ value: g, label: g === "all" ? "All process groups" : g }))}
            aria-label="Process group"
            className="w-52"
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="First-pass yield"
          value={`${avgYield.toFixed(0)}%`}
          hint="Target 97%"
          bar={avgYield}
          tone={avgYield < 95 ? "setup" : "run"}
        />
        <StatCard
          label="Cost of rework"
          value={money(rework)}
          hint="This month, material and press time"
          tone="idle"
        />
        <StatCard
          label="Production headcount"
          value={31}
          hint="Plus 20 on installation"
        />
        <StatCard
          label="Skills certified"
          value={`${certifiedPct.toFixed(0)}%`}
          hint="Of machine–operator pairings"
          bar={certifiedPct}
          tone="setup"
        />
      </div>

      <Panel
        title="Operator scorecard"
        count={rows.length}
        description="Output, yield and rework by person — open any row for their record against the line"
        bodyClassName="p-0"
        footer={
          <span>
            One operator on one line accounts for{" "}
            <b className="text-foreground">
              {Math.round((worst.reworkCost / rework) * 100)}%
            </b>{" "}
            of the month&apos;s rework cost. That is a training decision, not a
            hiring decision.
          </span>
        }
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Operator</TableHead>
                <TableHead>Primary machine</TableHead>
                <TableHead className="text-right">Jobs</TableHead>
                <TableHead className="text-right">Output / hour</TableHead>
                <TableHead className="text-right">First-pass yield</TableHead>
                <TableHead className="text-right">Rework cost</TableHead>
                <TableHead>Action</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => {
                const done = assigned.includes(o.id);
                return (
                  <TableRow
                    key={o.id}
                    {...rowProps(() => setSelected(o.id), selected === o.id)}
                  >
                    <TableCell className="font-medium">{o.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {machineById(o.machineId)?.name}
                    </TableCell>
                    <TableCell className="tabular text-right">{o.jobs}</TableCell>
                    <TableCell className="tabular text-right">
                      {o.outputPerHour}
                    </TableCell>
                    <TableCell className="text-right">
                      <StatusChip
                        tone={o.yield >= 94 ? "run" : o.yield >= 90 ? "setup" : "idle"}
                        className="ml-auto"
                      >
                        {o.yield}%
                      </StatusChip>
                    </TableCell>
                    <TableCell
                      className={`tabular text-right ${o.reworkCost > 500 ? "text-idle" : ""}`}
                    >
                      {money(o.reworkCost)}
                    </TableCell>
                    <TableCell>
                      <StatusChip
                        tone={
                          o.action === "On track"
                            ? "muted"
                            : o.action === "Can train others"
                              ? "run"
                              : "setup"
                        }
                      >
                        {o.action}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StopClick>
                        <Button
                          size="xs"
                          variant={done ? "ghost" : "outline"}
                          disabled={done}
                          onClick={() => {
                            setAssigned((a) => [...a, o.id]);
                            toast.success(`Training assigned to ${o.name}`, {
                              description: `${o.action} — scheduled with a certified operator, tracked to certification.`,
                            });
                          }}
                        >
                          <GraduationCapIcon />
                          {done ? "Assigned" : "Assign"}
                        </Button>
                        <RowChevron onOpen={() => setSelected(o.id)} label={o.name} />
                      </StopClick>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <OperatorDrawer
        id={selected}
        onClose={() => setSelected(null)}
        assigned={assigned}
        onAssign={(opId) => setAssigned((a) => [...a, opId])}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Skill matrix" description="Who can run what, unsupervised">
          <div className="flex flex-col gap-2.5">
            {skillMatrix.map((s) => {
              const pct = (s.certified / s.needed) * 100;
              return (
                <Meter
                  key={s.group}
                  label={s.group}
                  value={pct}
                  display={`${s.certified} / ${s.needed}`}
                  tone={pct >= 80 ? "run" : pct >= 50 ? "setup" : "idle"}
                  labelWidth="w-32"
                />
              );
            })}
          </div>
          <div className="mt-3">
            <Note tone="setup">
              One certified operator each on CNC and laser. When that person is
              on leave, two machines stop — which is part of why they sit idle.
            </Note>
          </div>
        </Panel>

        <Panel
          title="Onboarding a new hire"
          description="Same path for Baroda recruits and local hires"
        >
          <Timeline
            steps={[
              {
                title: "Day 1 — house standards",
                meta: "Safety, quality gates, who signs what",
                state: "done",
              },
              {
                title: "Week 1 — shadow an operator",
                meta: "Paired with a certified operator on the line",
                state: "done",
              },
              {
                title: "Week 2 — supervised runs",
                meta: "Yield tracked against the line average",
                state: "now",
              },
              {
                title: "Week 4 — certification",
                meta: "Cleared to run the machine alone",
                state: "todo",
              },
              {
                title: "Month 3 — review",
                meta: "Output, yield and rework against target",
                state: "todo",
              },
            ]}
          />
        </Panel>

        <Panel
          title="Where rework comes from"
          description="This month, by cause"
        >
          <div className="flex flex-col gap-2.5">
            {reworkCauses.map((r, i) => (
              <Meter
                key={r.cause}
                label={r.cause}
                value={r.pct}
                tone={i < 2 ? "idle" : i < 4 ? "setup" : "primary"}
                labelWidth="w-36"
              />
            ))}
          </div>
          <div className="mt-3">
            <Note>
              Colour mismatch and wrong artwork version — <b>47% together</b> —
              are both fixed by the preflight and first-article gates, not by
              working harder.
            </Note>
          </div>
        </Panel>
      </div>

      <Panel
        title="Quality gates on the floor"
        description="Checked on a tablet, photographed, timestamped"
      >
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              t: "Artwork preflight",
              m: "Resolution, bleed, colour profile, spelling. Before a single sheet is loaded.",
            },
            {
              t: "First article approval",
              m: "The first piece is photographed and passed before the run continues. This is where 90% becomes 98%.",
            },
            {
              t: "In-process check",
              m: "Every 100 pieces or 30 minutes, whichever comes first.",
            },
            {
              t: "Pre-dispatch check",
              m: "Count, finish, packing. Signed against the works order.",
            },
          ].map((g, i) => (
            <div key={g.t} className="rounded-lg border bg-muted/40 p-3">
              <div className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <span className="text-[13px] font-medium">{g.t}</span>
              </div>
              <p className="mt-1 text-[13px] text-muted-foreground">{g.m}</p>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record drawer                                                       */
/* ------------------------------------------------------------------ */

function OperatorDrawer({
  id,
  onClose,
  assigned,
  onAssign,
}: {
  id: string | null;
  onClose: () => void;
  assigned: string[];
  onAssign: (id: string) => void;
}) {
  const { operators, jobs } = useStore();

  const op = operators.find((o) => o.id === id);
  if (!op) return null;

  const machine = machineById(op.machineId);
  const lineAverage =
    operators.reduce((s, o) => s + o.yield, 0) / Math.max(operators.length, 1);
  const gap = op.yield - lineAverage;
  const totalRework = operators.reduce((s, o) => s + o.reworkCost, 0);
  const shareOfRework = (op.reworkCost / Math.max(totalRework, 1)) * 100;
  const todayJobs = jobs.filter((j) => j.machineId === op.machineId);
  const isAssigned = assigned.includes(op.id);

  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      eyebrow={`${machine?.group} · ${machine?.name}`}
      title={op.name}
      subtitle={`${op.jobs} jobs in the last 30 days at ${op.outputPerHour} an hour`}
      status={
        <>
          <StatusChip
            tone={op.yield >= 94 ? "run" : op.yield >= 90 ? "setup" : "idle"}
            dot
          >
            {op.yield}% first-pass yield
          </StatusChip>
          {op.action !== "On track" && (
            <StatusChip tone={op.action === "Can train others" ? "run" : "setup"}>
              {op.action}
            </StatusChip>
          )}
        </>
      }
      actions={
        <Button
          disabled={isAssigned}
          onClick={() => {
            onAssign(op.id);
            toast.success(`Training assigned to ${op.name}`, {
              description: `${op.action} — paired with a certified operator, tracked to certification.`,
            });
          }}
        >
          {isAssigned ? "Training assigned" : `Assign: ${op.action.toLowerCase()}`}
        </Button>
      }
    >
      <DetailFacts
        items={[
          { label: "Jobs, 30 days", value: op.jobs },
          { label: "Output / hour", value: op.outputPerHour },
          { label: "First-pass yield", value: `${op.yield}%` },
          { label: "Cost of rework", value: money(op.reworkCost) },
        ]}
      />

      <DetailSection title="Against the line">
        <Meter
          label={op.name}
          value={op.yield}
          display={`${op.yield}%`}
          tone={op.yield >= 94 ? "run" : op.yield >= 90 ? "setup" : "idle"}
          labelWidth="w-28"
        />
        <Meter
          label="Line average"
          value={lineAverage}
          display={`${lineAverage.toFixed(0)}%`}
          tone="muted"
          labelWidth="w-28"
        />
        <Meter
          label="Target"
          value={97}
          display="97%"
          tone="primary"
          labelWidth="w-28"
        />
        <Note tone={gap < -3 ? "idle" : gap < 0 ? "setup" : "primary"}>
          {gap < -3 ? (
            <>
              <b>{Math.abs(gap).toFixed(0)} points below the line average</b>, and{" "}
              {shareOfRework.toFixed(0)}% of the month&apos;s rework cost sits
              here. This is a training decision, not a hiring one.
            </>
          ) : gap < 0 ? (
            <>
              Just under the line average. {op.action} would close most of the
              gap.
            </>
          ) : (
            <>
              <b>Above the line average.</b> Worth pairing new hires with this
              operator during their first weeks.
            </>
          )}
        </Note>
      </DetailSection>

      <DetailSection title="Certified to run">
        <div className="flex flex-wrap gap-1.5">
          {op.certified.map((m) => (
            <StatusChip key={m} tone="run">
              {machineById(m)?.name ?? m}
            </StatusChip>
          ))}
          {machines
            .filter(
              (m) => m.group === machine?.group && !op.certified.includes(m.id)
            )
            .map((m) => (
              <StatusChip key={m.id} tone="muted">
                {m.name} — not certified
              </StatusChip>
            ))}
        </div>
      </DetailSection>

      <DetailSection
        title="On their machine today"
        aside={
          <span className="tabular text-xs text-muted-foreground">
            {todayJobs.reduce((s, j) => s + j.hours, 0).toFixed(1)} h booked
          </span>
        }
      >
        {todayJobs.length > 0 ? (
          <List>
            {todayJobs.map((j) => (
              <ListItem
                key={j.id}
                title={j.label}
                description={<span className="font-mono text-xs">{j.orderId}</span>}
                trailing={
                  <span className="tabular text-[13px] text-muted-foreground">
                    {j.hours.toFixed(1)} h
                  </span>
                }
              />
            ))}
          </List>
        ) : (
          <Note>
            Nothing scheduled on {machine?.name} today — this operator is
            available for another line, or for training.
          </Note>
        )}
      </DetailSection>

      <DetailSection title="Path to certification">
        <Timeline
          steps={[
            { title: "House standards", meta: "Safety, quality gates, sign-off", state: "done" },
            { title: "Shadowed a certified operator", meta: "Week 1", state: "done" },
            {
              title: "Supervised runs",
              meta: `Yield tracked against the ${lineAverage.toFixed(0)}% line average`,
              state: op.yield >= 94 ? "done" : "now",
            },
            {
              title: "Certified, unsupervised",
              meta: op.certified.length
                ? `${op.certified.length} machines`
                : "Not yet",
              state: op.certified.length ? "done" : "todo",
            },
            {
              title: "Can train others",
              meta: op.action === "Can train others" ? "Cleared" : "At 97% yield",
              state: op.action === "Can train others" ? "done" : "todo",
            },
          ]}
        />
      </DetailSection>
    </Modal>
  );
}
