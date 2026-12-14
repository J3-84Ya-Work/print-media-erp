"use client";

import * as React from "react";
import { PackagePlusIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";

import { DatePicker } from "@/components/date-picker";
import {
  DetailFacts,
  DetailSection,
  Field,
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
  Timeline,
  rowProps,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Dropdown } from "@/components/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, money } from "@/lib/data";
import { useStore } from "@/lib/store";

const wastage = [
  { material: "Flex banner", actual: 4.1, allowed: 5 },
  { material: "Vinyl", actual: 6.8, allowed: 6 },
  { material: "ACP sheet", actual: 9.2, allowed: 6 },
  { material: "DTF film", actual: 5.7, allowed: 5 },
  { material: "Acrylic", actual: 3.3, allowed: 6 },
];

export default function Inventory() {
  const { stock, shipments, receiveStock, issueStock } = useStore();
  const [query, setQuery] = React.useState("");
  const [store, setStore] = React.useState("all");
  const [lowOnly, setLowOnly] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);

  const [grnItem, setGrnItem] = React.useState(stock[0]?.id ?? "");
  const [grnQty, setGrnQty] = React.useState("");
  const [grnDate, setGrnDate] = React.useState<Date | undefined>(new Date());

  const [tried, setTried] = React.useState(false);

  const stores = ["all", ...new Set(stock.map((s) => s.store))];

  const free = (i: (typeof stock)[number]) => i.inHand - i.committed;
  const isLow = (i: (typeof stock)[number]) =>
    free(i) < 0 || i.inHand <= i.reorder;

  const rows = stock.filter((i) => {
    const q = query.trim().toLowerCase();
    return (
      (!q || i.name.toLowerCase().includes(q)) &&
      (store === "all" || i.store === store) &&
      (!lowOnly || isLow(i))
    );
  });

  const value = stock.reduce((s, i) => s + i.inHand * i.rate, 0);
  const short = stock.filter(isLow);

  const submitGrn = () => {
    const qty = Number(grnQty);
    const item = stock.find((s) => s.id === grnItem);
    setTried(true);
    if (!item || !qty || qty <= 0) return;
    receiveStock(grnItem, qty);
    toast.success(`GRN posted — ${qty} ${item.unit} of ${item.name}`, {
      description: `Stock now ${item.inHand + qty} ${item.unit}. Landed cost ${money(
        qty * item.rate
      )}.`,
    });
    setOpen(false);
    setTried(false);
    setGrnQty("");
  };

  return (
    <>
      <PageHeader
        title="Stores & purchase"
        lede="From the goods receipt note to the last metre issued against a job. Imports from China and local buying sit in the same ledger, with lead time built into the reorder point."
        actions={
          <Button onClick={() => setOpen(true)}>
            <PackagePlusIcon /> New GRN
          </Button>
        }
      />

      <Modal
        open={open}
        onOpenChange={setOpen}
        size="sm"
        title="Goods receipt note"
        subtitle="Quantity, batch and landed cost. Rejects go back to the supplier on record."
        onSubmit={submitGrn}
        actions={
          <>
            <Button type="submit">Post GRN</Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <Field label="Item">
          <Dropdown
            value={grnItem}
            onChange={setGrnItem}
            options={stock.map((s) => ({
              value: s.id,
              label: s.name,
              description: `${s.store} · ${s.inHand} ${s.unit} in hand`,
            }))}
          />
        </Field>
        <Field
          label="Quantity received"
          htmlFor="grnqty"
          hint={
            Number(grnQty) > 0 && stock.find((s) => s.id === grnItem)
              ? `Landed cost ${money(Number(grnQty) * stock.find((s) => s.id === grnItem)!.rate)}`
              : undefined
          }
          error={tried && !(Number(grnQty) > 0) && "Enter how many arrived."}
        >
          <Input
            id="grnqty"
            inputMode="numeric"
            value={grnQty}
            onChange={(e) => setGrnQty(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder="200"
            aria-invalid={tried && !(Number(grnQty) > 0)}
            autoFocus
          />
        </Field>
        <Field label="Received on">
          <DatePicker
            value={grnDate}
            onChange={setGrnDate}
            size="default"
            className="w-full"
          />
        </Field>
      </Modal>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Stock value"
          value={money(value)}
          hint={`Across ${stock.length} tracked items`}
        />
        <StatCard
          label="Below reorder level"
          value={short.length}
          hint={`${stock.filter((i) => free(i) < 0).length} of them block confirmed jobs`}
          tone="idle"
        />
        <StatCard
          label="In transit"
          value={money(shipments.reduce((s, x) => s + x.value, 0))}
          hint={`${shipments.length} shipments`}
          tone="setup"
        />
        <StatCard
          label="Longest lead time"
          value={`${Math.max(...stock.map((i) => i.leadDays))} d`}
          hint="Mugs from Guangzhou — the reorder point knows it"
        />
      </div>

      <Panel
        title="Stock ledger"
        count={rows.length}
        description="Reorder point accounts for lead time and committed jobs — open any row for cover and inbound"
        bodyClassName="p-0"
        actions={
          <>
            <div className="relative">
              <SearchIcon className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search materials…"
                className="h-8 w-48 pl-8"
              />
            </div>
            <Dropdown
              value={store}
              onChange={setStore}
              options={stores.map((s) => ({ value: s, label: s === "all" ? "All stores" : s }))}
              size="sm"
              aria-label="Filter by store"
              className="w-44"
            />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Switch checked={lowOnly} onCheckedChange={setLowOnly} />
              Short only
            </label>
          </>
        }
        footer="Free stock is what is left after committed jobs. A negative number is a press that will stop."
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Store</TableHead>
                <TableHead className="text-right">In hand</TableHead>
                <TableHead className="text-right">Committed</TableHead>
                <TableHead className="text-right">Free</TableHead>
                <TableHead className="text-right">Reorder at</TableHead>
                <TableHead className="text-right">Lead</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead>State</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => {
                const f = free(i);
                return (
                  <TableRow
                    key={i.id}
                    {...rowProps(() => setSelected(i.id), selected === i.id)}
                  >
                    <TableCell className="font-medium">{i.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {i.store}
                    </TableCell>
                    <TableCell className="tabular text-right">
                      {i.inHand.toLocaleString()} {i.unit}
                    </TableCell>
                    <TableCell className="tabular text-right text-muted-foreground">
                      {i.committed.toLocaleString()}
                    </TableCell>
                    <TableCell
                      className={`tabular text-right font-medium ${f < 0 ? "text-idle" : ""}`}
                    >
                      {f.toLocaleString()}
                    </TableCell>
                    <TableCell className="tabular text-right text-muted-foreground">
                      {i.reorder.toLocaleString()}
                    </TableCell>
                    <TableCell className="tabular text-right text-muted-foreground">
                      {i.leadDays} d
                    </TableCell>
                    <TableCell className="tabular text-right">
                      ${i.rate.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <StatusChip
                        tone={f < 0 ? "idle" : i.inHand <= i.reorder ? "setup" : "run"}
                        dot
                      >
                        {f < 0 ? "Short" : i.inHand <= i.reorder ? "Watch" : "Healthy"}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StopClick>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            receiveStock(i.id, Math.max(i.reorder, 10));
                            toast.success(
                              `Purchase order raised for ${i.name}`,
                              {
                                description: `${Math.max(i.reorder, 10)} ${i.unit} · ${i.supplier} · ${i.leadDays}-day lead time.`,
                              }
                            );
                          }}
                        >
                          Reorder
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={i.inHand <= 0}
                          onClick={() => {
                            const qty = Math.min(10, i.inHand);
                            issueStock(i.id, qty);
                            toast(`Issued ${qty} ${i.unit} of ${i.name}`, {
                              description: "Booked against the works order.",
                            });
                          }}
                        >
                          Issue
                        </Button>
                        <RowChevron onOpen={() => setSelected(i.id)} label={i.name} />
                      </StopClick>
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <EmptyRow colSpan={10}>Nothing matches those filters.</EmptyRow>
              )}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <StockDrawer id={selected} onClose={() => setSelected(null)} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Goods in transit" description="Import and local">
          <List>
            {shipments.map((s) => (
              <ListItem
                key={s.id}
                title={
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {s.id}
                    </span>
                    <StatusChip
                      tone={
                        s.status === "In transit"
                          ? "primary"
                          : s.status === "Arriving"
                            ? "run"
                            : "setup"
                      }
                    >
                      {s.status}
                    </StatusChip>
                  </span>
                }
                description={`${s.contents} · ${s.supplier} · expected ${formatDate(s.eta)}`}
                trailing={
                  <span className="tabular text-xs text-muted-foreground">
                    {money(s.value)}
                  </span>
                }
              />
            ))}
          </List>
        </Panel>

        <Panel title="Receipt to issue" description="The trail behind every metre">
          <Timeline
            steps={[
              {
                title: "Purchase order raised",
                meta: "Against reorder point and committed jobs",
                state: "done",
              },
              {
                title: "Goods receipt note",
                meta: "Quantity, batch, landed cost with freight and duty",
                state: "done",
              },
              {
                title: "Quality check at inward",
                meta: "Rejects returned to supplier, on record",
                state: "done",
              },
              {
                title: "Issued to works order",
                meta: "Barcode scan at the store window",
                state: "now",
              },
              {
                title: "Consumption vs estimate",
                meta: "Wastage lands back in the costing engine",
                state: "todo",
              },
              {
                title: "Finished goods to dispatch",
                meta: "Or back to stock as offcut",
                state: "todo",
              },
            ]}
          />
        </Panel>

        <Panel title="Wastage by material" description="Actual against allowance, 30 days">
          <div className="flex flex-col gap-2.5">
            {wastage.map((w) => (
              <Meter
                key={w.material}
                label={w.material}
                value={(w.actual / 12) * 100}
                display={`${w.actual}%`}
                tone={w.actual > w.allowed ? "idle" : "run"}
                labelWidth="w-28"
              />
            ))}
          </div>
          <div className="mt-3">
            <Note tone="setup">
              ACP is running <b>3.2 points</b> over allowance — roughly $740 a
              month. Nesting on the CNC would recover most of it.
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

function StockDrawer({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const { stock, shipments, receiveStock, issueStock } = useStore();

  const item = stock.find((s) => s.id === id);
  if (!item) return null;

  const free = item.inHand - item.committed;
  const short = free < 0;
  const cover = item.inHand <= item.reorder;
  const inbound = shipments.filter((s) =>
    s.contents.toLowerCase().includes(item.name.split(" ")[0].toLowerCase())
  );
  // Days of cover, from the commitment already on the books.
  const burnPerDay = item.committed / 14 || 0.1;
  const daysCover = Math.max(item.inHand / burnPerDay, 0);

  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      eyebrow={`${item.store} · ${item.supplier}`}
      title={item.name}
      subtitle={`Reorder at ${item.reorder} ${item.unit} · ${item.leadDays}-day lead time`}
      status={
        <StatusChip tone={short ? "idle" : cover ? "setup" : "run"} dot>
          {short ? "Short" : cover ? "Watch" : "Healthy"}
        </StatusChip>
      }
      actions={
        <>
          <Button
            onClick={() => {
              const qty = Math.max(item.reorder, 10);
              receiveStock(item.id, qty);
              toast.success(`Purchase order raised for ${item.name}`, {
                description: `${qty} ${item.unit} · ${item.supplier} · ${item.leadDays}-day lead time.`,
              });
            }}
          >
            Raise a purchase order
          </Button>
          <Button
            variant="outline"
            disabled={item.inHand <= 0}
            onClick={() => {
              const qty = Math.min(10, item.inHand);
              issueStock(item.id, qty);
              toast(`Issued ${qty} ${item.unit}`, {
                description: "Booked against the works order.",
              });
            }}
          >
            Issue to a job
          </Button>
        </>
      }
    >
      <DetailFacts
        items={[
          { label: "In hand", value: `${item.inHand.toLocaleString()} ${item.unit}` },
          { label: "Committed", value: `${item.committed.toLocaleString()} ${item.unit}` },
          {
            label: "Free",
            value: (
              <span className={short ? "text-idle" : undefined}>
                {free.toLocaleString()} {item.unit}
              </span>
            ),
          },
          {
            label: "Rate",
            value: `$${item.rate.toFixed(2)} / ${item.unit.replace(/s$/, "")}`,
          },
          {
            label: "Stock value",
            value: money(item.inHand * item.rate),
          },
          { label: "Lead time", value: `${item.leadDays} days` },
        ]}
      />

      <DetailSection title="Cover">
        <Meter
          label="Against reorder"
          value={Math.min((item.inHand / Math.max(item.reorder, 1)) * 100, 100)}
          display={`${item.inHand} / ${item.reorder}`}
          tone={cover ? "idle" : "run"}
          labelWidth="w-32"
        />
        <Meter
          label="Committed"
          value={Math.min((item.committed / Math.max(item.inHand, 1)) * 100, 100)}
          display={`${Math.round((item.committed / Math.max(item.inHand, 1)) * 100)}%`}
          tone={short ? "idle" : "setup"}
          labelWidth="w-32"
        />
        <Note tone={short ? "idle" : cover ? "setup" : "primary"}>
          {short ? (
            <>
              <b>Short by {Math.abs(free)} {item.unit}.</b> Jobs already promised
              need more than the store holds, and replacement takes{" "}
              {item.leadDays} days from {item.supplier}. Raise the order today or
              move the promised dates.
            </>
          ) : cover ? (
            <>
              <b>At the reorder point.</b> About {daysCover.toFixed(0)} days of
              cover at the current rate of issue, against a {item.leadDays}-day
              lead time — order now to avoid a stop.
            </>
          ) : (
            <>
              Roughly <b>{daysCover.toFixed(0)} days of cover</b> at the current
              rate of issue. Comfortable against the {item.leadDays}-day lead
              time.
            </>
          )}
        </Note>
      </DetailSection>

      {inbound.length > 0 && (
        <DetailSection title="On the water">
          <List>
            {inbound.map((s) => (
              <ListItem
                key={s.id}
                title={
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {s.id}
                    </span>
                    <StatusChip tone={s.status === "In transit" ? "primary" : "setup"}>
                      {s.status}
                    </StatusChip>
                  </span>
                }
                description={s.contents}
                trailing={
                  <span className="tabular text-xs text-muted-foreground">
                    {formatDate(s.eta)}
                  </span>
                }
              />
            ))}
          </List>
        </DetailSection>
      )}

      <DetailSection title="Receipt to issue">
        <Timeline
          steps={[
            { title: "Purchase order raised", meta: `${item.supplier}`, state: "done" },
            {
              title: "Goods receipt note",
              meta: "Quantity, batch, landed cost with freight and duty",
              state: "done",
            },
            {
              title: "Quality check at inward",
              meta: "Rejects returned to supplier, on record",
              state: "done",
            },
            {
              title: "Issued to works orders",
              meta: `${item.committed.toLocaleString()} ${item.unit} committed`,
              state: "now",
            },
            {
              title: "Consumption against estimate",
              meta: "Wastage feeds back into the costing engine",
              state: "todo",
            },
          ]}
        />
      </DetailSection>
    </Modal>
  );
}
