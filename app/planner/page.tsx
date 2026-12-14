"use client";

import * as React from "react";
import { CalendarPlusIcon, WandSparklesIcon } from "lucide-react";
import { toast } from "sonner";

import { DatePicker } from "@/components/date-picker";
import {
  DetailFacts,
  DetailSection,
  Modal,
} from "@/components/modal";
import {
  EmptyRow,
  Meter,
  Note,
  PageHeader,
  Panel,
  RowChevron,
  Scroller,
  StatCard,
  StatusChip,
  StopClick,
  rowProps,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Dropdown } from "@/components/dropdown";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  daysBetween,
  formatDate,
  machines,
  money,
  parseDate,
  TODAY,
} from "@/lib/data";
import { useStore } from "@/lib/store";

const DAY_START = 7;
const DAY_END = 19;
const SPAN = DAY_END - DAY_START;

export default function Planner() {
  const {
    jobs,
    queue,
    utilisation,
    idleHours,
    bookedHours,
    availableHours,
    scheduleJob,
    moveJob,
  } = useStore();

  const [day, setDay] = React.useState<Date | undefined>(TODAY);
  const [group, setGroup] = React.useState("all");
  const [selected, setSelected] = React.useState<string | null>(null);

  const groups = ["all", ...new Set(machines.map((m) => m.group))];
  const shown = machines.filter((m) => group === "all" || m.group === group);

  const capacity = availableHours ? (bookedHours / availableHours) * 100 : 0;
  const idleWindows = machines.filter((m) => {
    const load = utilisation[m.id] ?? 0;
    return load < 0.85;
  }).length;

  const gaps = (machineId: string) => {
    const list = jobs
      .filter((j) => j.machineId === machineId)
      .sort((a, b) => a.start - b.start);
    const out: { start: number; hours: number }[] = [];
    let cursor = DAY_START;
    for (const j of list) {
      if (j.start - cursor >= 0.75) {
        out.push({ start: cursor, hours: j.start - cursor });
      }
      cursor = Math.max(cursor, j.start + j.hours);
    }
    if (DAY_END - cursor >= 0.75) {
      out.push({ start: cursor, hours: DAY_END - cursor });
    }
    return out;
  };

  const firstFreeHour = (machineId: string) => {
    const g = gaps(machineId);
    return g.length ? g[0].start : DAY_START;
  };

  const potential = queue.reduce((s, q) => s + q.hours, 0);
  const potentialCapacity = availableHours
    ? ((bookedHours + potential) / availableHours) * 100
    : 0;

  const idleMachines = machines.filter((m) => (utilisation[m.id] ?? 0) < 0.3);

  return (
    <>
      <PageHeader
        title="Production planner"
        lede="Jobs are grouped by process, then dropped onto whichever machine frees up first. This is where idle hours turn into invoices."
        actions={
          <>
            <DatePicker value={day} onChange={setDay} />
            <Dropdown
              value={group}
              onChange={setGroup}
              options={groups.map((g) => ({ value: g, label: g === "all" ? "All process groups" : g }))}
              aria-label="Process group"
              className="w-52"
            />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scheduled"
          value={jobs.length}
          hint={`Across ${new Set(jobs.map((j) => j.machineId)).size} machines`}
        />
        <StatCard
          label="Booked hours"
          value={bookedHours.toFixed(1)}
          hint={`of ${availableHours} available`}
          bar={capacity}
          tone={capacity < 70 ? "setup" : "run"}
        />
        <StatCard
          label="Idle hours"
          value={idleHours.toFixed(1)}
          hint={`${idleWindows} machines with room today`}
          tone="idle"
        />
        <StatCard
          label="In the queue"
          value={queue.length}
          hint={`${potential.toFixed(1)} hours waiting to be placed`}
          tone="setup"
        />
      </div>

      <Panel
        title={`Shop floor — ${day ? day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "today"}`}
        description="Use the menu on any bar to move a job to another machine; utilisation recalculates immediately"
        actions={
          <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-run" /> Running
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-setup" /> Make-ready
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] border border-dashed border-idle" />{" "}
              Idle
            </span>
          </span>
        }
      >
        <Scroller>
          <div className="min-w-[860px]">
            <div className="grid grid-cols-[150px_1fr] text-xs">
              <div className="eyebrow pb-1.5">Machine</div>
              <div className="tabular flex pb-1.5 text-[10px] text-muted-foreground">
                {Array.from({ length: SPAN + 1 }, (_, i) => (
                  <span key={i} className="flex-1">
                    {String(DAY_START + i).padStart(2, "0")}
                  </span>
                ))}
              </div>

              {shown.map((m) => {
                const load = (utilisation[m.id] ?? 0) * 100;
                return (
                  <React.Fragment key={m.id}>
                    <div className="flex h-9 items-center gap-2 border-t pr-3">
                      <span
                        className="h-3.5 w-1 shrink-0 rounded-full"
                        style={{ background: `var(--${m.colour})` }}
                      />
                      <span className="truncate text-[12px] text-muted-foreground">
                        {m.name}
                      </span>
                      <span
                        className={`tabular ml-auto text-[11px] ${
                          load < 30 ? "text-idle" : "text-muted-foreground"
                        }`}
                      >
                        {Math.round(load)}%
                      </span>
                    </div>
                    <div className="relative h-9 border-t">
                      {Array.from({ length: SPAN }, (_, i) => (
                        <span
                          key={i}
                          className="absolute top-0 bottom-0 border-r border-border/60"
                          style={{ left: `${((i + 1) / SPAN) * 100}%` }}
                        />
                      ))}

                      {gaps(m.id).map((g) => (
                        <div
                          key={`gap-${m.id}-${g.start}`}
                          className="absolute top-1.5 bottom-1.5 flex items-center rounded-md border border-dashed border-idle/50 bg-idle-soft/50 px-2 text-[11px] text-idle"
                          style={{
                            left: `${((g.start - DAY_START) / SPAN) * 100}%`,
                            width: `${(g.hours / SPAN) * 100}%`,
                          }}
                        >
                          <span className="truncate">
                            {g.hours >= 1.5 ? `idle ${g.hours.toFixed(1)}h` : ""}
                          </span>
                        </div>
                      ))}

                      {jobs
                        .filter((j) => j.machineId === m.id)
                        .map((j) => (
                          <DropdownMenu key={j.id}>
                            <DropdownMenuTrigger
                              render={
                                <button
                                  className={`absolute top-1.5 bottom-1.5 flex items-center overflow-hidden rounded-md px-2 text-left text-[11px] text-white transition hover:brightness-110 ${
                                    j.kind === "setup" ? "bg-setup" : "bg-run"
                                  }`}
                                  style={{
                                    left: `${((j.start - DAY_START) / SPAN) * 100}%`,
                                    width: `${(j.hours / SPAN) * 100}%`,
                                  }}
                                  title={`${j.orderId} — ${j.label}`}
                                >
                                  <span className="truncate">
                                    {j.kind === "setup" ? "MR" : j.label}
                                  </span>
                                </button>
                              }
                            />
                            <DropdownMenuContent align="start">
                              <DropdownMenuGroup>
                                <DropdownMenuLabel>
                                  {j.orderId} · {j.hours.toFixed(1)} h
                                </DropdownMenuLabel>
                                {machines
                                  .filter(
                                    (t) => t.group === m.group && t.id !== m.id
                                  )
                                  .map((t) => (
                                    <DropdownMenuItem
                                      key={t.id}
                                      onClick={() => {
                                        moveJob(j.id, t.id);
                                        toast.success(
                                          `${j.label} moved to ${t.name}`,
                                          {
                                            description:
                                              "Utilisation and the promised date recalculated.",
                                          }
                                        );
                                      }}
                                    >
                                      Move to {t.name}
                                      <span className="ml-auto text-xs text-muted-foreground">
                                        {Math.round(
                                          (utilisation[t.id] ?? 0) * 100
                                        )}
                                        %
                                      </span>
                                    </DropdownMenuItem>
                                  ))}
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ))}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </Scroller>
      </Panel>

      <QueueDrawer
        id={selected}
        onClose={() => setSelected(null)}
        firstFreeHour={firstFreeHour}
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel
          title="Unscheduled queue"
          count={queue.length}
          description="Grouped by process so setups are shared — open any row to choose a machine"
          bodyClassName="p-0"
          footer={
            queue.length > 0 ? (
              <span>
                Placing all {queue.length} would take today from{" "}
                <b className="text-foreground">{Math.round(capacity)}%</b> to{" "}
                <b className="text-foreground">
                  {Math.round(potentialCapacity)}%
                </b>{" "}
                with no new sales.
              </span>
            ) : (
              "Queue is empty — everything on the floor is scheduled."
            )
          }
        >
          <Scroller className="mx-0 px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead className="min-w-[180px]">Process group</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  <TableHead>Promised</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.map((q) => {
                  const target = machines.find((m) => m.id === q.machineId)!;
                  const free = firstFreeHour(q.machineId);
                  return (
                    <TableRow
                      key={q.id}
                      {...rowProps(() => setSelected(q.id), selected === q.id)}
                    >
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {q.orderId}
                      </TableCell>
                      <TableCell className="font-medium">{q.client}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {q.processGroup}
                      </TableCell>
                      <TableCell className="tabular text-right">
                        {q.hours.toFixed(1)}
                      </TableCell>
                      <TableCell className="tabular">
                        {formatDate(q.promised)}
                      </TableCell>
                      <TableCell>
                        <StopClick>
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button variant="outline" size="xs">
                                  <CalendarPlusIcon /> Schedule
                                </Button>
                              }
                            />
                            <DropdownMenuContent align="end">
                              <DropdownMenuGroup>
                                <DropdownMenuLabel>
                                  Place {q.label}
                                </DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => {
                                    scheduleJob(q.id, target.id, free);
                                    toast.success(
                                      `${q.orderId} placed on ${target.name}`,
                                      {
                                        description: `Starts ${free.toFixed(1).replace(".0", ":00")} — ${q.hours} hours booked.`,
                                      }
                                    );
                                  }}
                                >
                                  {target.name}
                                  <span className="ml-auto text-xs text-muted-foreground">
                                    from{" "}
                                    {String(Math.floor(free)).padStart(2, "0")}:00
                                  </span>
                                </DropdownMenuItem>
                                {machines
                                  .filter(
                                    (m) =>
                                      m.group === target.group &&
                                      m.id !== target.id
                                  )
                                  .map((m) => (
                                    <DropdownMenuItem
                                      key={m.id}
                                      onClick={() => {
                                        scheduleJob(
                                          q.id,
                                          m.id,
                                          firstFreeHour(m.id)
                                        );
                                        toast.success(
                                          `${q.orderId} placed on ${m.name}`
                                        );
                                      }}
                                    >
                                      {m.name}
                                      <span className="ml-auto text-xs text-muted-foreground">
                                        {Math.round(
                                          (utilisation[m.id] ?? 0) * 100
                                        )}
                                        %
                                      </span>
                                    </DropdownMenuItem>
                                  ))}
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <RowChevron onOpen={() => setSelected(q.id)} label={`${q.orderId}, ${q.client}`} />
                        </StopClick>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {queue.length === 0 && (
                  <EmptyRow colSpan={6}>Everything is placed.</EmptyRow>
                )}
              </TableBody>
            </Table>
          </Scroller>
        </Panel>

        <Panel
          title="Planner suggestions"
          description="Reviewed by your supervisor before anything moves"
        >
          <List>
            {idleMachines.slice(0, 2).map((m) => {
              const candidate = queue.find((q) => {
                const t = machines.find((x) => x.id === q.machineId);
                return t?.group === m.group;
              });
              return (
                <ListItem
                  key={m.id}
                  icon={<WandSparklesIcon />}
                  tone="primary"
                  title={`${m.name} is at ${Math.round((utilisation[m.id] ?? 0) * 100)}%`}
                  description={
                    <>
                      {candidate
                        ? `${candidate.orderId} — ${candidate.label} (${candidate.hours} h) fits today and is promised ${formatDate(candidate.promised)}.`
                        : `Free for ${(m.shiftHours * (1 - (utilisation[m.id] ?? 0))).toFixed(1)} hours. Roughly ${money(m.shiftHours * (1 - (utilisation[m.id] ?? 0)) * m.ratePerHour * 3)} of work at standard rate.`}
                      {candidate && (
                        <Button
                          size="xs"
                          className="mt-2 block"
                          onClick={() => {
                            scheduleJob(
                              candidate.id,
                              m.id,
                              firstFreeHour(m.id)
                            );
                            toast.success(
                              `${candidate.orderId} placed on ${m.name}`,
                              {
                                description: `Recovers ${candidate.hours} idle machine hours.`,
                              }
                            );
                          }}
                        >
                          Apply
                        </Button>
                      )}
                    </>
                  }
                />
              );
            })}

            <ListItem
              title="Batch the flex jobs into one roll"
              description={
                <>
                  Same substrate and lamination. Saves three make-readies and 41
                  m² of material — about <b>$162</b>.
                </>
              }
            />

            <ListItem
              dot="idle"
              title="WO-8839 will miss the 12th"
              description="Board stock arrives on the 9th. Either split the run across UV Flatbed 1 and 3, or move the promise to the 14th and tell Atlas now."
            />
          </List>

          <div className="mt-3">
            <Note>
              <StatusChip tone="idle" className="mr-1.5">
                {idleMachines.length}
              </StatusChip>
              machines are under 30% today. Filling them is worth roughly{" "}
              <b>
                {money(
                  idleMachines.reduce(
                    (s, m) =>
                      s + m.shiftHours * (1 - (utilisation[m.id] ?? 0)) * m.ratePerHour,
                    0
                  ) * 22
                )}
              </b>{" "}
              a month at standard rate.
            </Note>
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record drawer                                                       */
/* ------------------------------------------------------------------ */

function QueueDrawer({
  id,
  onClose,
  firstFreeHour,
}: {
  id: string | null;
  onClose: () => void;
  firstFreeHour: (machineId: string) => number;
}) {
  const { queue, utilisation, scheduleJob } = useStore();

  const q = queue.find((x) => x.id === id);
  if (!q) return null;

  const target = machines.find((m) => m.id === q.machineId)!;
  const options = machines.filter((m) => m.group === target.group);
  const promised = daysBetween(TODAY, parseDate(q.promised));
  const worth = q.hours * target.ratePerHour;

  const place = (machineId: string, name: string) => {
    scheduleJob(q.id, machineId, firstFreeHour(machineId));
    toast.success(`${q.orderId} placed on ${name}`, {
      description: `${q.hours} hours booked — utilisation recalculated.`,
    });
    onClose();
  };

  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      eyebrow={`${q.orderId} · ${q.processGroup}`}
      title={q.client}
      subtitle={q.label}
      status={
        <StatusChip tone={promised <= 7 ? "idle" : "setup"} dot>
          {promised <= 0 ? "Overdue" : `${promised} days to promise`}
        </StatusChip>
      }
      actions={
        <Button onClick={() => place(target.id, target.name)}>
          Schedule on {target.name}
        </Button>
      }
    >
      <DetailFacts
        items={[
          { label: "Press hours", value: q.hours.toFixed(1) },
          { label: "Promised", value: formatDate(q.promised) },
          { label: "Process group", value: target.group },
          { label: "Standard value", value: money(worth) },
        ]}
      />

      <DetailSection title="Which machine takes it">
        <List>
          {options.map((m) => {
            const load = (utilisation[m.id] ?? 0) * 100;
            const free = firstFreeHour(m.id);
            return (
              <ListItem
                key={m.id}
                title={m.name}
                description={`$${m.ratePerHour}/h · free from ${String(Math.floor(free)).padStart(2, "0")}:00`}
                trailing={
                  <>
                    <div className="w-28">
                      <Meter
                        value={load}
                        display={`${Math.round(load)}%`}
                        tone={load < 30 ? "idle" : load < 60 ? "setup" : "run"}
                      />
                    </div>
                    <Button size="sm" variant="outline" onClick={() => place(m.id, m.name)}>
                      Place here
                    </Button>
                  </>
                }
              />
            );
          })}
        </List>
        <Note>
          Putting it on the least-loaded press in the group is what turns idle
          hours into invoices — the schedule and the promised date recalculate
          the moment you place it.
        </Note>
      </DetailSection>
    </Modal>
  );
}
