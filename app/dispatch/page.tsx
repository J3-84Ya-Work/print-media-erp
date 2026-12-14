"use client";

import * as React from "react";
import Link from "next/link";
import { LockIcon, TruckIcon } from "lucide-react";
import { toast } from "sonner";

import {
  DetailFacts,
  DetailSection,
  Modal,
} from "@/components/modal";
import {
  EmptyRow,
  KeyValue,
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
  type Tone,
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
import { delayCauses, formatDate, money } from "@/lib/data";
import { useStore } from "@/lib/store";

const crewTone: Record<string, Tone> = {
  "On site": "run",
  Waiting: "setup",
  Travelling: "primary",
  "Signed off": "muted",
};

export default function Dispatch() {
  const { orders, crews, setOrderStage, setCrewState } = useStore();
  const [filter, setFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<string | null>(null);

  const queue = orders.filter((o) =>
    ["Quality check", "Ready", "Finishing"].includes(o.stage)
  );
  const rows = queue.filter((o) => {
    if (filter === "held") return o.value - o.paid > 0 && o.terms !== "On account";
    if (filter === "install") return !!o.needsInstall;
    return true;
  });

  const dispatched = orders.filter((o) => o.stage === "Dispatched");
  const held = queue.filter(
    (o) => o.value - o.paid > 0 && o.terms !== "On account"
  );

  const release = (id: string, blocked: boolean, balance: number) => {
    if (blocked) {
      toast.error("Held at the payment gate", {
        description: `${money(balance)} outstanding. Receipt it on the Orders screen and the truck moves.`,
      });
      return;
    }
    setOrderStage(id, "Dispatched");
    toast.success(`${id} released`, {
      description: "Delivery note generated, driver notified.",
    });
  };

  return (
    <>
      <PageHeader
        title="Dispatch & installation"
        lede="The last mile, including the twenty people who work outside the walls. Banners, billboards and fascia boards are jobs with their own crew, site and sign-off."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ready to dispatch"
          value={queue.length}
          hint={`${money(queue.reduce((s, o) => s + o.value, 0))} waiting on the rack`}
        />
        <StatCard
          label="Held at the payment gate"
          value={held.length}
          hint={`${money(held.reduce((s, o) => s + (o.value - o.paid), 0))} to collect first`}
          tone="idle"
        />
        <StatCard
          label="Installations today"
          value={crews.filter((c) => c.state !== "Signed off").length}
          hint={`${crews.reduce((s, c) => s + c.people, 0)} people on site`}
          tone="setup"
        />
        <StatCard
          label="Dispatched"
          value={dispatched.length}
          hint="92% on time, rolling 30 days"
          tone="run"
        />
      </div>

      <Panel
        title="Dispatch queue"
        count={rows.length}
        description="The payment gate is checked before anything is loaded — open any row for the gate and the crew"
        bodyClassName="p-0"
        actions={
          <Dropdown
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Everything ready" },
              { value: "held", label: "Held on payment", dot: "idle" },
              { value: "install", label: "Needs installation", dot: "setup" },
            ]}
            size="sm"
            aria-label="Filter the queue"
            className="w-48"
          />
        }
        footer={
          <span className="flex flex-wrap items-center gap-2">
            <LockIcon className="size-3.5" />
            Group companies on account are released without a gate. Everyone else
            pays before the truck moves.
            <Link href="/orders" className="text-primary hover:underline">
              Take a payment
            </Link>
          </span>
        }
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="min-w-[190px]">Contents</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => {
                const balance = o.value - o.paid;
                const blocked = balance > 0 && o.terms !== "On account";
                return (
                  <TableRow
                    key={o.id}
                    {...rowProps(() => setSelected(o.id), selected === o.id)}
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {o.id}
                    </TableCell>
                    <TableCell className="font-medium">{o.client}</TableCell>
                    <TableCell className="max-w-[240px] text-muted-foreground">
                      <span className="line-clamp-2">{o.job}</span>
                      {o.needsInstall && (
                        <StatusChip tone="primary" className="mt-1">
                          Installation
                        </StatusChip>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {o.destination}
                    </TableCell>
                    <TableCell>
                      <StatusChip
                        tone={blocked ? "idle" : "run"}
                        dot={blocked}
                      >
                        {blocked
                          ? `Balance ${money(balance)}`
                          : o.terms === "On account"
                            ? "On account"
                            : "Paid"}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={blocked ? "idle" : "setup"} dot>
                        {blocked ? "Held" : o.stage}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StopClick>
                        <Button
                          size="xs"
                          variant={blocked ? "outline" : "default"}
                          onClick={() => release(o.id, blocked, balance)}
                        >
                          {blocked ? <LockIcon /> : <TruckIcon />}
                          {blocked ? "Held" : "Release"}
                        </Button>
                        <RowChevron onOpen={() => setSelected(o.id)} label={`${o.id}, ${o.client}`} />
                      </StopClick>
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <EmptyRow colSpan={7}>Nothing waiting — the rack is clear.</EmptyRow>
              )}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <DispatchDrawer id={selected} onClose={() => setSelected(null)} />

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Panel
          title="Installation crews"
          description="Working from a phone — job card, arrival, fitted photo, client signature"
        >
          <List>
            {crews.map((c) => (
              <ListItem
                key={c.id}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {c.name} — {c.site}
                    <StatusChip tone={crewTone[c.state]} dot>
                      {c.state}
                    </StatusChip>
                  </span>
                }
                trailing={
                  <span className="text-xs text-muted-foreground">
                    {c.people} people · {c.orderId}
                  </span>
                }
                description={
                  <>
                    {c.task}
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {(["Travelling", "On site", "Signed off"] as const).map(
                        (s) => (
                          <Button
                            key={s}
                            size="xs"
                            variant={c.state === s ? "default" : "outline"}
                            onClick={() => {
                              setCrewState(c.id, s);
                              toast.success(`${c.name} — ${s.toLowerCase()}`, {
                                description:
                                  s === "Signed off"
                                    ? "Client signature and fitted photo captured against the job."
                                    : `${c.site} · ${c.orderId}`,
                              });
                            }}
                          >
                            {s}
                          </Button>
                        )
                      )}
                    </span>
                  </>
                }
              />
            ))}
          </List>
          <div className="mt-3">
            <Note>
              Crews mark arrival, upload the fitted photograph and take the
              client&apos;s signature on the screen — that closes the job and
              releases the invoice.
            </Note>
          </div>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel title="Delivery note" description="Generated from the works order">
            <KeyValue label="Client" value={dispatched[0]?.client ?? "—"} />
            <KeyValue label="Contents" value={dispatched[0]?.job ?? "—"} />
            <KeyValue label="Vehicle" value="KN-4471-AB" />
            <KeyValue label="Driver" value="Patrick M." />
            <KeyValue label="Left plant" value="04 Aug, 08:40" />
            <KeyValue label="Proof of delivery" value="Signed + photo" tone="run" />
          </Panel>

          <Panel title="Where delays come from" description="Late deliveries, 90 days">
            <div className="flex flex-col gap-2.5">
              {delayCauses.map((d, i) => (
                <Meter
                  key={d.cause}
                  label={d.cause}
                  value={d.pct}
                  tone={i === 0 ? "idle" : i < 3 ? "setup" : "primary"}
                  labelWidth="w-36"
                />
              ))}
            </div>
            <div className="mt-3">
              <Note tone="setup">
                The top cause is <b>material not in stock</b> — which the reorder
                watch on the Stores screen is built to remove.
              </Note>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="After delivery" description="Closes the loop back to sales">
        <List className="md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            {
              t: "One-question feedback",
              m: "Sent on WhatsApp the day after. Low scores open a quality ticket automatically.",
            },
            {
              t: "Reorder prompt",
              m: "Consumable items — mugs, T-shirts, banners — get a reminder at the right interval for that client.",
            },
            {
              t: "Warranty on installations",
              m: "Billboards and fascia carry a service date. The crew is scheduled before the client has to call.",
            },
          ].map((c) => (
            <ListItem key={c.t} title={c.t} description={c.m} />
          ))}
        </List>
      </Panel>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record drawer                                                       */
/* ------------------------------------------------------------------ */

function DispatchDrawer({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const { orders, crews, setOrderStage, setCrewState } = useStore();

  const o = orders.find((x) => x.id === id);
  if (!o) return null;

  const balance = o.value - o.paid;
  const blocked = balance > 0 && o.terms !== "On account";
  const crew = crews.find((c) => c.orderId === o.id);

  return (
    <Modal
      open={!!id}
      onOpenChange={(x) => !x && onClose()}
      eyebrow={`${o.id} · ${o.destination ?? "destination to confirm"}`}
      title={o.client}
      subtitle={o.job}
      status={
        <>
          <StatusChip tone={blocked ? "idle" : "run"} dot>
            {blocked ? "Held at the gate" : "Clear to load"}
          </StatusChip>
          {o.needsInstall && <StatusChip tone="primary">Installation</StatusChip>}
        </>
      }
      actions={
        <>
          <Button
            disabled={blocked}
            onClick={() => {
              setOrderStage(o.id, "Dispatched");
              toast.success(`${o.id} released`, {
                description: "Delivery note generated, driver notified.",
              });
              onClose();
            }}
          >
            {blocked ? `Blocked — ${money(balance)} due` : "Release the load"}
          </Button>
          {crew && crew.state !== "Signed off" && (
            <Button
              variant="outline"
              onClick={() => {
                setCrewState(crew.id, "Signed off");
                toast.success(`${crew.name} signed off at ${crew.site}`, {
                  description: "Fitted photo and client signature captured.",
                });
              }}
            >
              Sign off the installation
            </Button>
          )}
        </>
      }
    >
      <DetailFacts
        items={[
          { label: "Order value", value: money(o.value) },
          { label: "Balance", value: balance > 0 ? money(balance) : "Paid" },
          { label: "Terms", value: o.terms },
          { label: "Promised", value: formatDate(o.due) },
          { label: "Destination", value: o.destination ?? "—", wide: true },
        ]}
      />

      <DetailSection title="Payment gate">
        <div
          className={`rounded-lg border p-3 ${blocked ? "border-idle/40 bg-idle-soft/40" : "border-run/40 bg-run-soft/40"}`}
        >
          <p className="text-[13px]">
            {blocked ? (
              <>
                <b className="text-idle">Held.</b> {money(balance)} of{" "}
                {money(o.value)} is outstanding on {o.terms.toLowerCase()} terms.
                Receipt it on the Orders screen and this releases itself.
              </>
            ) : o.terms === "On account" ? (
              <>
                <b className="text-run">Clear.</b> Group companies on account
                ship without a gate; the invoice follows the delivery note.
              </>
            ) : (
              <>
                <b className="text-run">Clear.</b> Paid in full — nothing is
                holding this load.
              </>
            )}
          </p>
          <div className="mt-2">
            <Meter
              value={(o.paid / o.value) * 100}
              display={`${Math.round((o.paid / o.value) * 100)}%`}
              tone={blocked ? "idle" : "run"}
            />
          </div>
        </div>
      </DetailSection>

      {crew && (
        <DetailSection title="Installation crew">
          <div className="rounded-lg border bg-muted/40 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium">{crew.name}</span>
              <StatusChip tone={crewTone[crew.state]} dot>
                {crew.state}
              </StatusChip>
              <span className="ml-auto text-xs text-muted-foreground">
                {crew.people} people · {crew.site}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-muted-foreground">{crew.task}</p>
          </div>
        </DetailSection>
      )}

      <DetailSection title="Last mile">
        <Timeline
          steps={[
            { title: "Pre-dispatch check", meta: "Count, finish, packing signed against the works order", state: "done" },
            {
              title: "Payment gate",
              meta: blocked ? `${money(balance)} outstanding` : "Cleared",
              state: blocked ? "now" : "done",
            },
            {
              title: "Loaded and delivery note issued",
              meta: o.stage === "Dispatched" ? "Vehicle KN-4471-AB" : "Waiting on the rack",
              state: o.stage === "Dispatched" ? "done" : blocked ? "todo" : "now",
            },
            {
              title: o.needsInstall ? "Installed on site" : "Delivered",
              meta: crew ? `${crew.name} · ${crew.site}` : (o.destination ?? ""),
              state: crew?.state === "Signed off" ? "done" : "todo",
            },
            {
              title: "Proof of delivery",
              meta: "Client signature and photo against the job",
              state: crew?.state === "Signed off" ? "done" : "todo",
            },
          ]}
        />
      </DetailSection>

      <DetailSection title="Delivery note">
        <KeyValue label="Contents" value={o.job} />
        <KeyValue label="Vehicle" value="KN-4471-AB" />
        <KeyValue label="Driver" value="Patrick M." />
        <KeyValue label="Route" value={o.destination ?? "—"} />
      </DetailSection>
    </Modal>
  );
}
