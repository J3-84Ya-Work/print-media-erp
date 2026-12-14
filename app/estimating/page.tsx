"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";

import { DatePicker } from "@/components/date-picker";
import {
  KeyValue,
  Note,
  PageHeader,
  Panel,
  Scroller,
  StatusChip,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Dropdown } from "@/components/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  computeCosting,
  costingItems,
  machineById,
  money,
  rates,
} from "@/lib/data";
import { useStore } from "@/lib/store";

export default function Estimating() {
  const router = useRouter();
  const { addQuote, utilisation } = useStore();

  const [itemId, setItemId] = React.useState("tshirt-dtf");
  const [qty, setQty] = React.useState(300);
  const [isGroup, setIsGroup] = React.useState(true);
  const [marginPct, setMarginPct] = React.useState(35);
  const [wastage, setWastage] = React.useState<number | null>(null);
  const [trips, setTrips] = React.useState(1);
  const [client, setClient] = React.useState("Atlas Logistics");
  const [delivery, setDelivery] = React.useState<Date | undefined>(
    new Date(2026, 7, 15)
  );

  const item = costingItems.find((c) => c.id === itemId)!;
  const machine = machineById(item.machineId)!;

  React.useEffect(() => {
    setWastage(null); // each item carries its own default allowance
  }, [itemId]);

  const costing = computeCosting({
    item,
    qty,
    isGroup,
    marginPct: marginPct / 100,
    wastagePct: wastage ?? item.wastagePct,
    deliveryTrips: trips,
  });

  const belowFloor = costing.marginPct < rates.marginFloor;

  // What the same job would cost if it ran on the least-loaded machine in the
  // same process group — the "put it on the idle press" suggestion.
  const idleAlternative = React.useMemo(() => {
    const sameGroup = costingItems.filter((c) => c.id !== item.id);
    const cheaper = sameGroup
      .map((c) => ({
        c,
        load: utilisation[c.machineId] ?? 1,
      }))
      .filter((x) => x.load < 0.3)
      .sort((a, b) => a.load - b.load)[0];
    return cheaper?.c;
  }, [item.id, utilisation]);

  const createQuote = () => {
    if (costing.belowMoq) {
      toast.error("Below minimum order quantity", {
        description: `${item.label} has a floor of ${item.moq} ${item.unit}s. Raise the quantity or apply the short-run surcharge.`,
      });
      return;
    }
    const id = addQuote({
      client,
      job: `${qty} × ${item.label}`,
      value: Math.round(costing.price),
      cost: Math.round(costing.totalCost),
      terms: isGroup ? "On account" : "50 / 50",
      validTill: (delivery ?? new Date()).toISOString().slice(0, 10),
    });
    toast.success(`${id} drafted`, {
      description: `${client} — ${money(costing.price)} at ${(
        costing.marginPct * 100
      ).toFixed(1)}% margin.`,
      action: { label: "Open", onClick: () => router.push("/quotations") },
    });
  };

  return (
    <>
      <PageHeader
        title="Estimating & costing"
        lede="The part that goes wrong in most print ERPs. Nothing here overrides your manager's judgement — it shows the floor below which the job loses money, and lets him price above it with his eyes open."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <Panel title="Job specification" description="Change anything — the build-up recalculates as you type">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="est-client">Client</Label>
              <Input
                id="est-client"
                value={client}
                onChange={(e) => setClient(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label>Item</Label>
              <Dropdown
                value={itemId}
                onChange={setItemId}
                options={costingItems.map((c) => ({
                  value: c.id,
                  label: c.label,
                  description: `Minimum ${c.moq} ${c.unit}s`,
                }))}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="qty">
                Quantity ({item.unit}s) · floor {item.moq}
              </Label>
              <Input
                id="qty"
                inputMode="numeric"
                value={qty}
                onChange={(e) =>
                  setQty(Math.max(Number(e.target.value.replace(/[^\d]/g, "")) || 0, 0))
                }
                aria-invalid={costing.belowMoq}
              />
              <div className="flex flex-wrap gap-1.5">
                {[item.moq, 100, 250, 500, 1000].map((n) => (
                  <Button
                    key={n}
                    variant="outline"
                    size="xs"
                    onClick={() => setQty(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Machine route</Label>
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px]">
                {machine.name}
                <span className="text-muted-foreground">
                  {" "}
                  · ${machine.ratePerHour}/h ·{" "}
                  {Math.round((utilisation[machine.id] ?? 0) * 100)}% loaded
                  today
                </span>
              </div>
            </div>

            <div className="grid gap-2">
              <Label>Delivery date</Label>
              <DatePicker
                value={delivery}
                onChange={setDelivery}
                size="default"
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <div>
                <Label htmlFor="grp" className="cursor-pointer">
                  Atlas group company
                </Label>
                <p className="text-xs text-muted-foreground">
                  Applies the standing 10% discount
                </p>
              </div>
              <Switch id="grp" checked={isGroup} onCheckedChange={setIsGroup} />
            </div>

            <div className="grid gap-2">
              <div className="flex items-baseline justify-between">
                <Label>Target margin</Label>
                <span className="tabular text-sm font-medium">{marginPct}%</span>
              </div>
              <Slider
                value={[marginPct]}
                min={5}
                max={80}
                step={1}
                onValueChange={(v) =>
                  setMarginPct(Array.isArray(v) ? v[0] : (v as number))
                }
              />
            </div>

            <div className="grid gap-2">
              <div className="flex items-baseline justify-between">
                <Label>Wastage allowance</Label>
                <span className="tabular text-sm font-medium">
                  {(wastage ?? item.wastagePct).toFixed(1)}%
                </span>
              </div>
              <Slider
                value={[wastage ?? item.wastagePct]}
                min={0}
                max={15}
                step={0.5}
                onValueChange={(v) =>
                  setWastage(Array.isArray(v) ? v[0] : (v as number))
                }
              />
            </div>

            <div className="grid gap-2">
              <Label>Delivery trips</Label>
              <Dropdown
                value={String(trips)}
                onChange={(v) => setTrips(Number(v))}
                options={[1, 2, 3, 4].map((n) => ({
                  value: String(n),
                  label: `${n} trip${n > 1 ? "s" : ""}`,
                  description: money(n * rates.deliveryFlat),
                }))}
              />
            </div>

            {costing.belowMoq ? (
              <Note tone="idle">
                <b>Below MOQ.</b> The floor for {item.label.toLowerCase()} is{" "}
                {item.moq} {item.unit}s. The system blocks the quote or applies
                your short-run surcharge — your rule, enforced every time.
              </Note>
            ) : (
              <Note>
                <b>MOQ satisfied.</b> {qty} {item.unit}s against a floor of{" "}
                {item.moq}.
              </Note>
            )}

            <Button onClick={createQuote} disabled={costing.belowMoq || qty === 0}>
              Create quotation
            </Button>
          </div>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel
            title="Cost build-up"
            description="Every element the job actually consumes"
            bodyClassName="p-0"
            actions={
              <StatusChip tone="muted">
                {qty} {item.unit}s · {costing.pressHours.toFixed(1)} press hours
              </StatusChip>
            }
          >
            <Scroller className="mx-0 px-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Element</TableHead>
                    <TableHead className="min-w-[200px]">Basis</TableHead>
                    <TableHead className="text-right">Per {item.unit}</TableHead>
                    <TableHead className="text-right">Job total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {costing.lines.map((l) => (
                    <TableRow key={l.label}>
                      <TableCell className="font-medium">{l.label}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {l.basis}
                      </TableCell>
                      <TableCell className="tabular text-right">
                        ${l.perUnit.toFixed(2)}
                      </TableCell>
                      <TableCell className="tabular text-right">
                        ${l.total.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Scroller>
          </Panel>

          <Panel title="Price" description="Cost, margin, discount, quoted value">
            <KeyValue label="Total cost" value={`$${costing.totalCost.toFixed(2)}`} />
            <KeyValue
              label={`Break-even price per ${item.unit}`}
              value={`$${costing.costPerUnit.toFixed(2)}`}
            />
            <KeyValue
              label={`Target margin ${marginPct}%`}
              value={`$${costing.margin.toFixed(2)}`}
            />
            {isGroup && (
              <KeyValue
                label="Group discount −10%"
                value={`−$${costing.discount.toFixed(2)}`}
                tone="idle"
              />
            )}
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-2.5">
              <span className="text-[13px] text-accent-foreground">
                Quoted price · ${costing.pricePerUnit.toFixed(2)} per {item.unit}
              </span>
              <b className="display tabular text-2xl text-accent-foreground">
                {money(costing.price, 2)}
              </b>
            </div>

            <div className="mt-3">
              {belowFloor ? (
                <Note tone="setup">
                  <span className="flex items-start gap-2">
                    <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-setup" />
                    <span>
                      <b>
                        Margin check: {(costing.marginPct * 100).toFixed(1)}%.
                      </b>{" "}
                      Below your {rates.marginFloor * 100}% floor, so this quote
                      needs the unit head&apos;s sign-off. Options: raise the
                      quantity so the setup spreads further
                      {idleAlternative
                        ? `, or route it to the idle ${
                            machineById(idleAlternative.machineId)?.name
                          }`
                        : ""}
                      .
                    </span>
                  </span>
                </Note>
              ) : (
                <Note>
                  <b>Margin {(costing.marginPct * 100).toFixed(1)}%</b> — above
                  the {rates.marginFloor * 100}% floor. No approval needed;
                  your estimator can send it.
                </Note>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Rate card"
          description="Group price against outside price — yours to set"
          bodyClassName="p-0"
          footer="The system never refuses your price. It refuses to go below cost silently."
        >
          <Scroller className="mx-0 px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">MOQ</TableHead>
                  <TableHead className="text-right">Group</TableHead>
                  <TableHead className="text-right">Outside</TableHead>
                  <TableHead className="text-right">Cost now</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costingItems.map((c) => {
                  const unitCost = computeCosting({
                    item: c,
                    qty: Math.max(c.moq * 4, 100),
                    isGroup: false,
                    marginPct: 0,
                  }).costPerUnit;
                  const margin = (c.outsidePrice - unitCost) / c.outsidePrice;
                  return (
                    <TableRow
                      key={c.id}
                      className={c.id === itemId ? "bg-accent/40" : undefined}
                    >
                      <TableCell className="font-medium">{c.label}</TableCell>
                      <TableCell className="tabular text-right">
                        {c.moq}
                      </TableCell>
                      <TableCell className="tabular text-right">
                        ${c.groupPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="tabular text-right">
                        ${c.outsidePrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="tabular text-right text-muted-foreground">
                        ${unitCost.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusChip
                          tone={margin >= 0.4 ? "run" : margin >= 0.25 ? "setup" : "idle"}
                          className="ml-auto"
                        >
                          {(margin * 100).toFixed(0)}%
                        </StatusChip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Scroller>
        </Panel>

        <Panel
          title="Rules that protect the price"
          description="Configured once, applied on every quote"
        >
          <List>
            {[
              {
                t: "Minimum order quantity per item",
                m: "50 T-shirts, 50 mugs, 5 m² of flex. Below the floor: block, or add the short-run surcharge you decide.",
              },
              {
                t: "Quantity breaks",
                m: "Slabs at 50 / 100 / 250 / 500 / 1000, priced from real setup absorption instead of guesswork.",
              },
              {
                t: "Margin floor with approval",
                m: `Anything under ${rates.marginFloor * 100}% needs the unit head's sign-off. It is logged, so you can see who discounted what.`,
              },
              {
                t: "Idle-machine incentive",
                m: "An optional discount band that only opens on machines running under 40% — fills capacity without touching your standard price list.",
              },
              {
                t: "Manual override, always",
                m: "The manager prices whatever he wants. The system records the variance and shows it against actual cost after the job closes.",
              },
            ].map((r) => (
              <ListItem key={r.t} title={r.t} description={r.m} />
            ))}
          </List>
        </Panel>
      </div>
    </>
  );
}
