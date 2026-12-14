"use client";

import * as React from "react";
import { BanknoteIcon, MoreHorizontalIcon } from "lucide-react";
import { toast } from "sonner";

import {
  DetailFacts,
  DetailSection,
  Field,
  Modal,
} from "@/components/modal";
import {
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
  machineById,
  money,
  parseDate,
  TODAY,
  type Order,
  type ProductionStage,
} from "@/lib/data";
import { useStore } from "@/lib/store";

const stageTone: Record<ProductionStage, Tone> = {
  Queued: "setup",
  Printing: "run",
  Finishing: "run",
  "Quality check": "setup",
  Ready: "run",
  Dispatched: "muted",
};

const STAGES: ProductionStage[] = [
  "Queued",
  "Printing",
  "Finishing",
  "Quality check",
  "Ready",
  "Dispatched",
];

export default function Orders() {
  const { orders, recordPayment, setOrderStage } = useStore();
  const [terms, setTerms] = React.useState("all");
  const [paying, setPaying] = React.useState<Order | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [amount, setAmount] = React.useState("");
  const [tried, setTried] = React.useState(false);

  const rows = orders.filter((o) => terms === "all" || o.terms === terms);

  const live = orders.filter((o) => o.stage !== "Dispatched");
  const advance = orders
    .filter((o) => o.stage === "Queued" || o.stage === "Printing")
    .reduce((s, o) => s + o.paid, 0);
  const dueOnDelivery = orders
    .filter((o) => o.stage === "Ready" || o.stage === "Quality check")
    .reduce((s, o) => s + (o.value - o.paid), 0);
  const overdue = orders.filter(
    (o) => o.invoicedOn && daysBetween(parseDate(o.invoicedOn), TODAY) > 30 && o.paid < o.value
  );

  const openPayment = (o: Order) => {
    setPaying(o);
    const balance = o.value - o.paid;
    const suggested = o.terms === "50 / 50" && o.paid === 0 ? o.value / 2 : balance;
    setAmount(String(Math.round(suggested)));
  };

  const confirmPayment = () => {
    if (!paying) return;
    const n = Number(amount);
    setTried(true);
    if (!n || n <= 0) return;
    recordPayment(paying.id, n);
    toast.success(`${money(n)} receipted against ${paying.id}`, {
      description:
        n >= paying.value - paying.paid
          ? "Balance cleared — the dispatch gate is open."
          : `Balance now ${money(paying.value - paying.paid - n)}.`,
    });
    setPaying(null);
    setTried(false);
  };

  const termsSplit = (
    ["50 / 50", "On account", "Advance", "Cash on delivery"] as const
  ).map((t) => {
    const list = orders.filter((o) => o.terms === t);
    const total = orders.reduce((s, o) => s + o.value, 0) || 1;
    return {
      terms: t,
      pct: (list.reduce((s, o) => s + o.value, 0) / total) * 100,
    };
  });

  return (
    <>
      <PageHeader
        title="Orders & payments"
        lede="Advance, cash on delivery, 50/50, or on account for group companies — each order carries its own terms, and production and dispatch respect them without anyone having to remember."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Live orders"
          value={live.length}
          hint={`${money(live.reduce((s, o) => s + o.value, 0))} in the works`}
        />
        <StatCard
          label="Advance collected"
          value={money(advance)}
          hint="Against jobs not yet finished"
          tone="run"
        />
        <StatCard
          label="Balance due on delivery"
          value={money(dueOnDelivery)}
          hint="Held at the dispatch gate until receipted"
          tone="setup"
        />
        <StatCard
          label="Overdue"
          value={money(overdue.reduce((s, o) => s + (o.value - o.paid), 0))}
          hint={`${overdue.length} invoices past 30 days`}
          tone="idle"
        />
      </div>

      <Panel
        title="Order book"
        count={rows.length}
        description="Payment state travels with the job — open any row for milestones and production"
        bodyClassName="p-0"
        actions={
          <Dropdown
            value={terms}
            onChange={setTerms}
            options={[
              { value: "all", label: "All payment terms" },
              ...["50 / 50", "Advance", "Cash on delivery", "On account"].map((t) => ({
                value: t,
                label: t,
              })),
            ]}
            size="sm"
            aria-label="Filter by payment terms"
            className="w-48"
          />
        }
        footer="Record a payment and the Dispatch screen unlocks that order — the rule sits in the system, not in someone's memory."
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="min-w-[190px]">Job</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Terms</TableHead>
                <TableHead className="min-w-[150px]">Payment</TableHead>
                <TableHead>Production</TableHead>
                <TableHead>Due</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => {
                const pct = (o.paid / o.value) * 100;
                const late =
                  o.invoicedOn &&
                  o.paid < o.value &&
                  daysBetween(parseDate(o.invoicedOn), TODAY) > 30;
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
                    </TableCell>
                    <TableCell className="tabular text-right font-medium">
                      {money(o.value)}
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={o.terms === "On account" ? "primary" : "muted"}>
                        {o.terms}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <Meter
                        value={pct}
                        display={pct >= 100 ? "Paid" : `${Math.round(pct)}%`}
                        tone={pct >= 100 ? "run" : late ? "idle" : "setup"}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={stageTone[o.stage]} dot>
                        {o.stage}
                      </StatusChip>
                    </TableCell>
                    <TableCell className="tabular">
                      {late ? (
                        <span className="font-medium text-idle">
                          +{daysBetween(parseDate(o.invoicedOn!), TODAY)} d
                        </span>
                      ) : (
                        formatDate(o.due)
                      )}
                    </TableCell>
                    <TableCell>
                      <StopClick>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={o.paid >= o.value}
                          onClick={() => openPayment(o)}
                        >
                          <BanknoteIcon /> Payment
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label={`Move ${o.id}`}
                              >
                                <MoreHorizontalIcon />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              <DropdownMenuLabel>Move stage</DropdownMenuLabel>
                              {STAGES.map((s) => (
                                <DropdownMenuItem
                                  key={s}
                                  disabled={s === o.stage}
                                  onClick={() => {
                                    setOrderStage(o.id, s);
                                    toast.success(`${o.id} → ${s.toLowerCase()}`);
                                  }}
                                >
                                  {s}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <RowChevron onOpen={() => setSelected(o.id)} label={`${o.id}, ${o.client}`} />
                      </StopClick>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <OrderDrawer
        id={selected}
        onClose={() => setSelected(null)}
        onTakePayment={(o) => {
          setSelected(null);
          openPayment(o);
        }}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Payment terms in use" description="Share of order value">
          <div className="flex flex-col gap-2.5">
            {termsSplit.map((t, i) => (
              <Meter
                key={t.terms}
                label={t.terms}
                value={t.pct}
                tone={i === 0 ? "primary" : i === 1 ? "press" : i === 2 ? "run" : "setup"}
                labelWidth="w-32"
              />
            ))}
          </div>
        </Panel>

        <Panel
          title="Automatic follow-up"
          description="Polite, timed, in the client's language"
        >
          <List>
            {[
              {
                t: "3 days before due",
                m: "Invoice restated with the payment reference, on WhatsApp and email.",
              },
              {
                t: "Due date",
                m: "Reminder to the client, copy to your accounts desk.",
              },
              {
                t: "Past 30 days",
                m: "Escalates to the unit head with the full statement attached. New orders for that client need approval.",
              },
            ].map((s) => (
              <ListItem key={s.t} title={s.t} description={s.m} />
            ))}
          </List>
        </Panel>

        <Panel
          title="Job costing, after the fact"
          description="WO-8828 · quoted against actual"
        >
          <KeyValue label="Quoted value" value="$8,900.00" />
          <KeyValue label="Estimated cost" value="$6,986.00" />
          <KeyValue label="Actual material issued" value="$7,240.00" tone="idle" />
          <KeyValue label="Extra press hours" value="$118.00" tone="idle" />
          <KeyValue label="Rework — 14 pieces" value="$96.60" tone="idle" />
          <div className="mt-3 flex items-baseline justify-between rounded-lg border border-primary/30 bg-accent px-3 py-2.5">
            <span className="text-[13px] text-accent-foreground">
              Actual margin 16.3% (quoted 21.5%)
            </span>
            <b className="display tabular text-xl text-accent-foreground">
              $1,445
            </b>
          </div>
          <div className="mt-3">
            <Note tone="setup">
              The gap is wastage on the white underbase. Feed it back into the
              estimate and the next quote for this item is right.
            </Note>
          </div>
        </Panel>
      </div>

      <Modal
        open={!!paying}
        onOpenChange={(o) => {
          if (!o) {
            setPaying(null);
            setTried(false);
          }
        }}
        size="sm"
        eyebrow={paying?.id}
        title="Record a payment"
        subtitle={paying?.client}
        onSubmit={confirmPayment}
        actions={
          <>
            <Button type="submit">Receipt payment</Button>
            <Button type="button" variant="outline" onClick={() => setPaying(null)}>
              Cancel
            </Button>
          </>
        }
      >
        {paying && (
          <DetailFacts
            items={[
              { label: "Order value", value: money(paying.value) },
              { label: "Paid so far", value: money(paying.paid) },
              { label: "Balance", value: money(paying.value - paying.paid), wide: true },
            ]}
          />
        )}
        <Field
          label="Amount received (USD)"
          htmlFor="amt"
          error={tried && !(Number(amount) > 0) && "Enter an amount to receipt."}
        >
          <Input
            id="amt"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            aria-invalid={tried && !(Number(amount) > 0)}
            autoFocus
          />
        </Field>
        {paying && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAmount(String(Math.round(paying.value / 2)))}
            >
              50% advance
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAmount(String(Math.round(paying.value - paying.paid)))}
            >
              Full balance
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record drawer                                                       */
/* ------------------------------------------------------------------ */

function OrderDrawer({
  id,
  onClose,
  onTakePayment,
}: {
  id: string | null;
  onClose: () => void;
  onTakePayment: (o: Order) => void;
}) {
  const { orders, quotes, jobs, setOrderStage } = useStore();

  const o = orders.find((x) => x.id === id);
  if (!o) return null;

  const quote = quotes.find((q) => q.id === o.quoteId);
  const balance = o.value - o.paid;
  const stageIndex = STAGES.indexOf(o.stage);
  const onFloor = jobs.filter((j) => j.orderId === o.id);
  const pressHours = onFloor.reduce((s, j) => s + j.hours, 0);
  const late =
    o.invoicedOn && balance > 0 && daysBetween(parseDate(o.invoicedOn), TODAY) > 30;

  // How the terms break the money into instalments.
  const milestones =
    o.terms === "50 / 50"
      ? [
          { label: "Advance — 50%", amount: o.value / 2 },
          { label: "Balance on delivery — 50%", amount: o.value / 2 },
        ]
      : o.terms === "Advance"
        ? [{ label: "Full advance", amount: o.value }]
        : o.terms === "Cash on delivery"
          ? [{ label: "On delivery", amount: o.value }]
          : [{ label: "Invoiced to the group account", amount: o.value }];

  let covered = o.paid;
  const withState = milestones.map((m) => {
    const paid = Math.min(covered, m.amount);
    covered -= paid;
    return { ...m, paid, done: paid >= m.amount - 0.01 };
  });

  return (
    <Modal
      open={!!id}
      onOpenChange={(x) => !x && onClose()}
      eyebrow={`${o.id} · from ${o.quoteId}`}
      title={o.client}
      subtitle={o.job}
      status={
        <>
          <StatusChip tone={stageTone[o.stage]} dot>
            {o.stage}
          </StatusChip>
          <StatusChip tone={balance > 0 ? (late ? "idle" : "setup") : "run"}>
            {balance > 0 ? `${money(balance)} due` : "Paid"}
          </StatusChip>
        </>
      }
      actions={
        <>
          <Button disabled={balance <= 0} onClick={() => onTakePayment(o)}>
            Record a payment
          </Button>
          {stageIndex < STAGES.length - 1 && (
            <Button
              variant="outline"
              onClick={() => {
                const next = STAGES[stageIndex + 1];
                setOrderStage(o.id, next);
                toast.success(`${o.id} → ${next.toLowerCase()}`);
              }}
            >
              Move to {STAGES[stageIndex + 1].toLowerCase()}
            </Button>
          )}
        </>
      }
    >
      <DetailFacts
        items={[
          { label: "Order value", value: money(o.value) },
          { label: "Received", value: money(o.paid) },
          { label: "Terms", value: o.terms },
          {
            label: "Due",
            value: late ? (
              <span className="text-idle">
                {daysBetween(parseDate(o.invoicedOn!), TODAY)} days overdue
              </span>
            ) : (
              formatDate(o.due)
            ),
          },
          { label: "Destination", value: o.destination ?? "—", wide: true },
        ]}
      />

      <DetailSection
        title="Payment"
        aside={
          <span className="tabular text-xs text-muted-foreground">
            {Math.round((o.paid / o.value) * 100)}% collected
          </span>
        }
      >
        <List>
          {withState.map((m) => (
            <ListItem
              key={m.label}
              dot={m.done ? "run" : "muted"}
              title={m.label}
              trailing={
                <>
                  <span className="tabular text-[13px] font-medium">
                    {money(m.amount)}
                  </span>
                  <StatusChip tone={m.done ? "run" : "setup"}>
                    {m.done ? "Received" : `${money(m.amount - m.paid)} due`}
                  </StatusChip>
                </>
              }
            />
          ))}
        </List>
        {balance > 0 && o.terms !== "On account" && (
          <Note tone="setup">
            Dispatch is gated on this balance — the truck does not move until it
            is receipted.
          </Note>
        )}
      </DetailSection>

      <DetailSection title="Production">
        <Timeline
          steps={STAGES.map((s, i) => ({
            title: s,
            meta:
              i < stageIndex
                ? "Complete"
                : i === stageIndex
                  ? "Now"
                  : `Planned before ${formatDate(o.due)}`,
            state: i < stageIndex ? "done" : i === stageIndex ? "now" : "todo",
          }))}
        />
      </DetailSection>

      {onFloor.length > 0 && (
        <DetailSection
          title="On the floor"
          aside={
            <span className="tabular text-xs text-muted-foreground">
              {pressHours.toFixed(1)} press hours
            </span>
          }
        >
          <List>
            {onFloor.map((j) => (
              <ListItem
                key={j.id}
                title={j.label}
                description={machineById(j.machineId)?.name}
                trailing={
                  <span className="tabular text-[13px] text-muted-foreground">
                    {String(Math.floor(j.start)).padStart(2, "0")}:
                    {String(Math.round((j.start % 1) * 60)).padStart(2, "0")} ·{" "}
                    {j.hours.toFixed(1)} h
                  </span>
                }
              />
            ))}
          </List>
        </DetailSection>
      )}

      {quote && (
        <DetailSection title="Priced at">
          <KeyValue label={`${quote.id} · v${quote.version}`} value={money(quote.value)} />
          <KeyValue label="Estimated cost" value={money(quote.cost)} />
          <KeyValue
            label="Expected margin"
            value={`${(((quote.value - quote.cost) / quote.value) * 100).toFixed(1)}%`}
            tone={(quote.value - quote.cost) / quote.value >= 0.3 ? "run" : "idle"}
          />
        </DetailSection>
      )}
    </Modal>
  );
}
