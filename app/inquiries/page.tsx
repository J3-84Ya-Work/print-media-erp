"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownUpIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { DatePicker } from "@/components/date-picker";
import { Dropdown, type Option } from "@/components/dropdown";
import {
  DetailFacts,
  DetailSection,
  Field,
  Modal,
} from "@/components/modal";
import { List, ListItem } from "@/components/list";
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
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
import { Textarea } from "@/components/ui/textarea";
import {
  costingItems,
  daysBetween,
  formatDate,
  machines,
  money,
  parseDate,
  priorityScore,
  TODAY,
  type Inquiry,
  type InquiryStatus,
  type Source,
} from "@/lib/data";
import { useStore } from "@/lib/store";

const statusTone: Record<InquiryStatus, Tone> = {
  New: "muted",
  Estimating: "setup",
  Quoted: "setup",
  Approved: "run",
  Lost: "idle",
};

const sourceTone: Record<Source, Tone> = {
  Group: "primary",
  Corporate: "muted",
  Referral: "press",
};

type SortKey = "score" | "value" | "wantedBy";

const sourceOptions: Option<Source>[] = [
  { value: "Group", label: "Group", description: "Atlas company · standing 10% discount", dot: "primary" },
  { value: "Corporate", label: "Corporate house", description: "Full rate card", dot: "muted" },
  { value: "Referral", label: "Referral", description: "Recorded against who sent it", dot: "press" },
];

const sourceFilter: Option[] = [
  { value: "all", label: "All sources" },
  ...sourceOptions.map((o) => ({ value: o.value, label: o.value, dot: o.dot })),
];

const statusFilter: Option[] = [
  { value: "all", label: "Any status" },
  ...(Object.keys(statusTone) as InquiryStatus[]).map((v) => ({
    value: v,
    label: v,
    dot: statusTone[v],
  })),
];

const sortOptions: Option<SortKey>[] = [
  { value: "score", label: "Priority score" },
  { value: "value", label: "Order value" },
  { value: "wantedBy", label: "Deadline" },
];

const machineOptions: Option[] = machines.map((m) => ({
  value: m.id,
  label: m.name,
  description: `${m.group} · $${m.ratePerHour}/h`,
}));

export default function Inquiries() {
  const router = useRouter();
  const { inquiries, utilisation, addInquiry, setInquiryStatus, convertInquiry } =
    useStore();

  const [query, setQuery] = React.useState("");
  const [source, setSource] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [sort, setSort] = React.useState<SortKey>("score");
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);

  // new-inquiry form
  const [client, setClient] = React.useState("");
  const [requirement, setRequirement] = React.useState("");
  const [value, setValue] = React.useState("");
  const [newSource, setNewSource] = React.useState<Source>("Corporate");
  const [machineId, setMachineId] = React.useState("UV1");
  const [wantedBy, setWantedBy] = React.useState<Date | undefined>(
    new Date(2026, 7, 20)
  );
  const [tried, setTried] = React.useState(false);

  const maxValue = Math.max(...inquiries.map((i) => i.value), 1);
  const scored = inquiries.map((i) => ({
    ...i,
    score: priorityScore(i, utilisation, maxValue),
  }));

  const rows = scored
    .filter((i) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        i.client.toLowerCase().includes(q) ||
        i.requirement.toLowerCase().includes(q) ||
        i.id.toLowerCase().includes(q);
      return (
        matchesQuery &&
        (source === "all" || i.source === source) &&
        (status === "all" || i.status === status)
      );
    })
    .sort((a, b) => {
      if (sort === "value") return b.value - a.value;
      if (sort === "wantedBy") return a.wantedBy.localeCompare(b.wantedBy);
      return b.score - a.score;
    });

  const open24 = inquiries.filter(
    (i) =>
      i.status === "New" &&
      (TODAY.getTime() - new Date(i.received).getTime()) / 86_400_000 > 1
  );

  const moqFloor = (inq: Inquiry) => {
    const item = costingItems.find((c) => c.machineId === inq.machineId);
    if (!item) return false;
    const match = inq.requirement.match(/(\d[\d,]*)\s*(t-shirt|shirt|mug|piece)/i);
    if (!match) return false;
    return Number(match[1].replace(/,/g, "")) < item.moq;
  };

  const submit = () => {
    setTried(true);
    if (!client.trim() || !requirement.trim()) return;
    const id = addInquiry({
      client: client.trim(),
      source: newSource,
      requirement: requirement.trim(),
      process: machines.find((m) => m.id === machineId)?.group ?? "",
      value: Number(value) || 0,
      wantedBy: (wantedBy ?? TODAY).toISOString().slice(0, 10),
      machineId,
    });
    toast.success(`${id} opened`, {
      description: `${client.trim()} — scored and queued on the desk.`,
    });
    setOpen(false);
    setTried(false);
    setClient("");
    setRequirement("");
    setValue("");
  };

  return (
    <>
      <PageHeader
        title="Inquiry desk"
        lede="Every request lands in one queue no matter how it arrived — group email, a WhatsApp message, a walk-in, or a referral call. Nothing sits in someone's inbox where you cannot see it."
        actions={
          <Button onClick={() => setOpen(true)}>
            <PlusIcon /> New inquiry
          </Button>
        }
      />

      <Modal
        open={open}
        onOpenChange={setOpen}
        size="md"
        title="New inquiry"
        subtitle="Twenty seconds at the counter. The desk scores it and puts it in the queue."
        onSubmit={submit}
        actions={
          <>
            <Button type="submit">Open inquiry</Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <Field
          label="Client"
          htmlFor="client"
          error={tried && !client.trim() && "Who is the work for?"}
        >
          <Input
            id="client"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Riverline Breweries, Atlas Logistics, …"
            aria-invalid={tried && !client.trim()}
            autoFocus
          />
        </Field>
        <Field
          label="Requirement"
          htmlFor="req"
          error={tried && !requirement.trim() && "Say what they want printed."}
        >
          <Textarea
            id="req"
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
            placeholder="500 T-shirts, chest and back branding"
            rows={2}
            aria-invalid={tried && !requirement.trim()}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Source">
            <Dropdown
              value={newSource}
              onChange={setNewSource}
              options={sourceOptions}
            />
          </Field>
          <Field label="Process / machine">
            <Dropdown
              value={machineId}
              onChange={setMachineId}
              options={machineOptions}
            />
          </Field>
          <Field label="Estimated value (USD)" htmlFor="val" hint="A rough figure is fine.">
            <Input
              id="val"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="8900"
            />
          </Field>
          <Field label="Wanted by">
            <DatePicker
              value={wantedBy}
              onChange={setWantedBy}
              size="default"
              className="w-full"
            />
          </Field>
        </div>
      </Modal>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open inquiries"
          value={inquiries.filter((i) => i.status !== "Lost").length}
          hint={`${money(
            inquiries
              .filter((i) => i.status !== "Lost")
              .reduce((s, i) => s + i.value, 0)
          )} of potential work`}
        />
        <StatCard
          label="Unanswered over 24h"
          value={open24.length}
          hint={`${money(open24.reduce((s, i) => s + i.value, 0))} going cold`}
          tone="idle"
        />
        <StatCard
          label="Response time"
          value="6h 20m"
          hint="Was two days when this ran on email"
          tone="run"
        />
        <StatCard
          label="Captured automatically"
          value="78%"
          hint="Email, WhatsApp and web form parsed on arrival"
        />
      </div>

      <Panel
        title="Prioritised queue"
        count={rows.length}
        description="Scored on value, deadline, client tier and free capacity — open any row for the full record"
        bodyClassName="p-0"
        actions={
          <>
            <div className="relative">
              <SearchIcon className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search client or job…"
                className="h-8 w-56 pl-8"
              />
            </div>
            <Dropdown
              value={source}
              onChange={setSource}
              options={sourceFilter}
              size="sm"
              aria-label="Filter by source"
              className="w-40"
            />
            <Dropdown
              value={status}
              onChange={setStatus}
              options={statusFilter}
              size="sm"
              aria-label="Filter by status"
              className="w-40"
            />
            <Dropdown
              value={sort}
              onChange={setSort}
              options={sortOptions}
              size="sm"
              icon={<ArrowDownUpIcon />}
              aria-label="Sort by"
              className="w-44"
            />
          </>
        }
        footer={
          <span>
            Showing {rows.length} of {inquiries.length}. Rows flagged{" "}
            <StatusChip tone="idle">Below MOQ</StatusChip> fall under your
            minimum order quantity — the desk catches it before anyone quotes it.
          </span>
        }
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Score</TableHead>
                <TableHead>Ref</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="min-w-[220px]">Requirement</TableHead>
                <TableHead>Process</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Wanted by</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow
                  key={i.id}
                  {...rowProps(() => setSelected(i.id), selected === i.id)}
                >
                  <TableCell>
                    <StatusChip
                      tone={
                        i.score >= 85 ? "idle" : i.score >= 70 ? "setup" : "muted"
                      }
                    >
                      {i.score}
                    </StatusChip>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {i.id}
                  </TableCell>
                  <TableCell className="font-medium">{i.client}</TableCell>
                  <TableCell>
                    <StatusChip tone={sourceTone[i.source]}>
                      {i.source}
                    </StatusChip>
                  </TableCell>
                  <TableCell className="max-w-[280px] text-muted-foreground">
                    <span className="line-clamp-2">{i.requirement}</span>
                    {moqFloor(i) && (
                      <StatusChip tone="idle" className="mt-1">
                        Below MOQ
                      </StatusChip>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {i.process}
                  </TableCell>
                  <TableCell className="tabular text-right font-medium">
                    {money(i.value)}
                  </TableCell>
                  <TableCell className="tabular">
                    {formatDate(i.wantedBy)}
                  </TableCell>
                  <TableCell>
                    <StatusChip tone={statusTone[i.status]} dot>
                      {i.status}
                    </StatusChip>
                  </TableCell>
                  <TableCell>
                    <StopClick>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={`Actions for ${i.id}`}
                          >
                            <MoreHorizontalIcon />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>{i.id}</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => {
                              const q = convertInquiry(i.id);
                              toast.success(`${q} drafted`, {
                                description: `${i.client} — open Quotations to price and send it.`,
                                action: {
                                  label: "Open",
                                  onClick: () => router.push("/quotations"),
                                },
                              });
                            }}
                          >
                            Convert to quotation
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => router.push("/estimating")}
                          >
                            Price it in the estimator
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => {
                              setInquiryStatus(i.id, "Estimating");
                              toast.success(`${i.id} moved to estimating`);
                            }}
                          >
                            Mark estimating
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setInquiryStatus(i.id, "Lost", "Closed on the desk");
                              toast(`${i.id} marked lost`, {
                                description: "Reason recorded against the client.",
                              });
                            }}
                          >
                            Mark lost
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <RowChevron onOpen={() => setSelected(i.id)} label={`${i.id}, ${i.client}`} />
                    </StopClick>
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <EmptyRow colSpan={10}>Nothing matches those filters.</EmptyRow>
              )}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <InquiryDrawer
        id={selected}
        onClose={() => setSelected(null)}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Capture channels"
          description="Nothing needs re-typing"
        >
          <List>
              {[
              {
                t: "Group & corporate email",
                m: "The shared inbox is read automatically — client, item, quantity and deadline are pulled out and an inquiry is opened.",
              },
              {
                t: "WhatsApp Business",
                m: "The number clients already use. Artwork and photos attach straight to the inquiry.",
              },
              {
                t: "Walk-in & phone",
                m: "A twenty-second form for the counter. Referral source is recorded so you can see who sends you work.",
              },
              ].map((c) => (
                <ListItem key={c.t} title={c.t} description={c.m} />
              ))}
            </List>
        </Panel>

        <Panel
          title="How the score is built"
          description="You set the weights — this is the starting point"
        >
          <KeyValue label="Order value" value="30%" />
          <KeyValue label="Deadline pressure" value="25%" />
          <KeyValue label="Client tier (group / key account)" value="20%" />
          <KeyValue label="Free capacity on the required machine" value="15%" />
          <KeyValue label="Expected margin on the job" value="10%" />
          <div className="mt-3">
            <Note>
              An acrylic job that keeps the <b>idle CNC</b> running scores higher
              than a same-value job queued behind a booked press. That is the
              rule that fills your machines.
            </Note>
          </div>
        </Panel>

        <Panel
          title="Follow-up, handled"
          description="Drafted automatically, sent by your sales desk"
        >
          <List>
              {[
              {
                d: "Day 2 — gentle nudge",
                m: "\"Quotation Q-1183 for 4,000 mugs is ready. Shall we block press time for the 18th?\"",
              },
              {
                d: "Day 5 — value reminder",
                m: "Restates delivery date and payment terms, offers a revised quantity break.",
              },
              {
                d: "Day 9 — close or park",
                m: "Marked lost with a reason code, so you learn why work goes elsewhere.",
              },
              ].map((s) => (
                <ListItem key={s.d} title={s.d} description={s.m} />
              ))}
            </List>
        </Panel>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record drawer                                                       */
/* ------------------------------------------------------------------ */

function InquiryDrawer({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { inquiries, quotes, orders, utilisation, setInquiryStatus, convertInquiry } =
    useStore();

  const inq = inquiries.find((i) => i.id === id);
  if (!inq) return null;

  const machine = machines.find((m) => m.id === inq.machineId);
  const load = (utilisation[inq.machineId] ?? 0) * 100;
  const maxValue = Math.max(...inquiries.map((x) => x.value), 1);
  const score = priorityScore(inq, utilisation, maxValue);
  const days = daysBetween(TODAY, parseDate(inq.wantedBy));
  const quote = quotes.find((q) => q.inquiryId === inq.id);
  const order = quote ? orders.find((o) => o.quoteId === quote.id) : undefined;

  // The same weights the desk scores on, shown as the arithmetic behind them.
  const parts = [
    {
      label: "Order value",
      weight: 30,
      got: Math.min(inq.value / maxValue, 1) * 30,
      why: `${money(inq.value)} against a ${money(maxValue)} top inquiry`,
    },
    {
      label: "Deadline pressure",
      weight: 25,
      got: (1 - Math.min(Math.max(days, 0) / 45, 1)) * 25,
      why: days < 0 ? "Past the date already" : `${days} days to go`,
    },
    {
      label: "Client tier",
      weight: 20,
      got: inq.source === "Group" ? 20 : inq.source === "Corporate" ? 14 : 10,
      why:
        inq.source === "Group"
          ? "Atlas group company"
          : `${inq.source} account`,
    },
    {
      label: "Free capacity",
      weight: 15,
      got: (1 - (utilisation[inq.machineId] ?? 0.6)) * 15,
      why: `${machine?.name} is ${Math.round(load)}% loaded today`,
    },
    { label: "Expected margin", weight: 10, got: 8, why: "From the rate card" },
  ];

  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      eyebrow={`${inq.id} · received ${formatDate(inq.received)}`}
      title={inq.client}
      subtitle={inq.requirement}
      status={
        <>
          <StatusChip tone={statusTone[inq.status]} dot>
            {inq.status}
          </StatusChip>
          <StatusChip tone={sourceTone[inq.source]}>{inq.source}</StatusChip>
        </>
      }
      actions={
        <>
          <Button
            onClick={() => {
              const q = convertInquiry(inq.id);
              toast.success(`${q} drafted`, {
                description: `${inq.client} — priced from the rate card, ready to send.`,
                action: {
                  label: "Open",
                  onClick: () => router.push("/quotations"),
                },
              });
              onClose();
            }}
          >
            Convert to quotation
          </Button>
          <Button variant="outline" onClick={() => router.push("/estimating")}>
            Price in the estimator
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setInquiryStatus(inq.id, "Lost", "Closed on the desk");
              toast(`${inq.id} marked lost`);
              onClose();
            }}
          >
            Mark lost
          </Button>
        </>
      }
    >
      <DetailFacts
        items={[
          { label: "Value", value: money(inq.value) },
          {
            label: "Wanted by",
            value: (
              <span className={days <= 7 ? "text-idle" : undefined}>
                {formatDate(inq.wantedBy)} · {days} d
              </span>
            ),
          },
          { label: "Process", value: inq.process },
          { label: "Machine", value: machine?.name ?? "—" },
        ]}
      />

      <DetailSection
        title="Priority score"
        aside={
          <StatusChip tone={score >= 85 ? "idle" : score >= 70 ? "setup" : "muted"}>
            {score} / 100
          </StatusChip>
        }
      >
        <div className="flex flex-col gap-2.5">
          {parts.map((p) => (
            <div key={p.label} className="flex flex-col gap-1">
              <Meter
                label={p.label}
                value={(p.got / p.weight) * 100}
                display={`${p.got.toFixed(0)} / ${p.weight}`}
                tone={p.got / p.weight > 0.66 ? "run" : p.got / p.weight > 0.33 ? "setup" : "muted"}
                labelWidth="w-32"
              />
              <span className="pl-[8.5rem] text-[11px] text-muted-foreground">
                {p.why}
              </span>
            </div>
          ))}
        </div>
      </DetailSection>

      <DetailSection title="Capacity on the required machine">
        <div className="rounded-lg border bg-muted/40 p-3">
          <Meter
            label={machine?.name ?? ""}
            value={load}
            tone={load < 30 ? "idle" : load < 60 ? "setup" : "run"}
            labelWidth="w-32"
          />
          <p className="mt-2 text-[13px] text-muted-foreground">
            {load < 30
              ? `This press is nearly idle — winning this job costs you almost no capacity you were otherwise selling.`
              : load > 85
                ? `This press is close to full. Winning this job means moving something, or promising a later date.`
                : `Room to take this job without moving anything already promised.`}
          </p>
        </div>
      </DetailSection>

      <DetailSection title="Where it has got to">
        <Timeline
          steps={[
            {
              title: "Inquiry received",
              meta: `${formatDate(inq.received)} · ${inq.source.toLowerCase()} channel`,
              state: "done",
            },
            {
              title: "Estimated",
              meta: quote ? `Priced at ${money(quote.value)}` : "Not priced yet",
              state: quote ? "done" : inq.status === "Estimating" ? "now" : "todo",
            },
            {
              title: quote ? `Quoted — ${quote.id}` : "Quoted",
              meta: quote ? `${quote.status} · v${quote.version}` : "No quotation raised",
              state: quote ? (quote.status === "Approved" ? "done" : "now") : "todo",
            },
            {
              title: order ? `On the floor — ${order.id}` : "Works order",
              meta: order ? `${order.stage} · due ${formatDate(order.due)}` : "Opens when the client approves",
              state: order ? "now" : "todo",
            },
          ]}
        />
      </DetailSection>

      {inq.note && (
        <Note tone="setup">
          <b>Desk note.</b> {inq.note}
        </Note>
      )}
    </Modal>
  );
}
