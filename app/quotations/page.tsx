"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontalIcon, SearchIcon } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  lostReasons,
  money,
  parseDate,
  TODAY,
  type QuoteStatus,
} from "@/lib/data";
import { useStore } from "@/lib/store";

const tone: Record<QuoteStatus, Tone> = {
  Draft: "muted",
  Sent: "setup",
  Approved: "run",
  Lost: "idle",
};

export default function Quotations() {
  const router = useRouter();
  const { quotes, orders, setQuoteStatus, reviseQuote } = useStore();
  const [tab, setTab] = React.useState("all");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const rows = quotes.filter((q) => {
    const s = query.trim().toLowerCase();
    const matches =
      !s ||
      q.client.toLowerCase().includes(s) ||
      q.job.toLowerCase().includes(s) ||
      q.id.toLowerCase().includes(s);
    return matches && (tab === "all" || q.status === tab);
  });

  const open = quotes.filter((q) => q.status === "Sent" || q.status === "Draft");
  const approved = quotes.filter((q) => q.status === "Approved");
  const lost = quotes.filter((q) => q.status === "Lost");
  const hitRate =
    approved.length + lost.length > 0
      ? (approved.length / (approved.length + lost.length)) * 100
      : 0;

  const expiryTone = (validTill: string, status: QuoteStatus): Tone => {
    if (status !== "Sent") return "muted";
    const days = daysBetween(TODAY, parseDate(validTill));
    return days <= 0 ? "idle" : days <= 3 ? "setup" : "muted";
  };

  return (
    <>
      <PageHeader
        title="Quotations & approvals"
        lede="One document, versioned, sent from the system and approved by the client with a link — no chasing signatures on printed paper."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open quotations"
          value={open.length}
          hint={money(open.reduce((s, q) => s + q.value, 0))}
        />
        <StatCard
          label="Approved"
          value={approved.length}
          hint={`${hitRate.toFixed(0)}% hit rate against decided quotes`}
          tone="run"
        />
        <StatCard
          label="Average turnaround"
          value="6h"
          hint="Inquiry to quote in the client's hands"
        />
        <StatCard
          label="Lost, with reason"
          value={lost.length}
          hint="Every loss carries a reason code"
          tone="idle"
        />
      </div>

      <Panel
        title="Quotation register"
        count={rows.length}
        description="Every version kept — open any row to see the margin, the trail and the linked order"
        bodyClassName="p-0"
        actions={
          <>
            <div className="relative">
              <SearchIcon className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search quotes…"
                className="h-8 w-48 pl-8"
              />
            </div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as string)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="Draft">Draft</TabsTrigger>
                <TabsTrigger value="Sent">Sent</TabsTrigger>
                <TabsTrigger value="Approved">Approved</TabsTrigger>
                <TabsTrigger value="Lost">Lost</TabsTrigger>
              </TabsList>
            </Tabs>
          </>
        }
        footer="Approving a quotation opens the works order on the Orders screen in the same second."
      >
        <Scroller className="mx-0 px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quote</TableHead>
                <TableHead>Ver</TableHead>
                <TableHead>Client</TableHead>
                <TableHead className="min-w-[200px]">Job</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Margin</TableHead>
                <TableHead>Terms</TableHead>
                <TableHead>Valid till</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((q) => {
                const margin = (q.value - q.cost) / q.value;
                const days = daysBetween(TODAY, parseDate(q.validTill));
                return (
                  <TableRow
                    key={q.id}
                    {...rowProps(() => setSelected(q.id), selected === q.id)}
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {q.id}
                    </TableCell>
                    <TableCell className="tabular text-muted-foreground">
                      v{q.version}
                    </TableCell>
                    <TableCell className="font-medium">{q.client}</TableCell>
                    <TableCell className="max-w-[260px] text-muted-foreground">
                      <span className="line-clamp-2">{q.job}</span>
                      {q.lostReason && (
                        <StatusChip tone="idle" className="mt-1">
                          {q.lostReason}
                        </StatusChip>
                      )}
                    </TableCell>
                    <TableCell className="tabular text-right font-medium">
                      {money(q.value)}
                    </TableCell>
                    <TableCell className="text-right">
                      <StatusChip
                        tone={margin >= 0.3 ? "run" : "setup"}
                        className="ml-auto"
                      >
                        {(margin * 100).toFixed(0)}%
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StatusChip tone="muted">{q.terms}</StatusChip>
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={expiryTone(q.validTill, q.status)}>
                        {q.status === "Sent" && days <= 0
                          ? "Expired"
                          : formatDate(q.validTill)}
                      </StatusChip>
                    </TableCell>
                    <TableCell>
                      <StatusChip tone={tone[q.status]} dot>
                        {q.status}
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
                              aria-label={`Actions for ${q.id}`}
                            >
                              <MoreHorizontalIcon />
                            </Button>
                          }
                        />
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuLabel>
                              {q.id} · v{q.version}
                            </DropdownMenuLabel>
                            {q.status === "Draft" && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setQuoteStatus(q.id, "Sent");
                                  toast.success(`${q.id} sent to ${q.client}`, {
                                    description:
                                      "PDF on email and WhatsApp, with an approve link.",
                                  });
                                }}
                              >
                                Send to client
                              </DropdownMenuItem>
                            )}
                            {q.status !== "Approved" && (
                              <DropdownMenuItem
                                onClick={() => {
                                  const existing = orders.find(
                                    (o) => o.quoteId === q.id
                                  );
                                  setQuoteStatus(q.id, "Approved");
                                  toast.success(`${q.id} approved`, {
                                    description: existing
                                      ? `${existing.id} is already on the floor for ${q.client} — no duplicate raised.`
                                      : `Works order opened for ${q.client}.`,
                                    action: {
                                      label: "See order",
                                      onClick: () => router.push("/orders"),
                                    },
                                  });
                                }}
                              >
                                Mark approved
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => {
                                reviseQuote(q.id);
                                toast(`${q.id} revised to v${q.version + 1}`, {
                                  description:
                                    "Previous version kept for the audit trail.",
                                });
                              }}
                            >
                              Raise a revision
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                setQuoteStatus(q.id, "Lost", "Price too high")
                              }
                            >
                              Lost — price
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setQuoteStatus(q.id, "Lost", "Lead time too long")
                              }
                            >
                              Lost — lead time
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <RowChevron onOpen={() => setSelected(q.id)} label={`${q.id}, ${q.client}`} />
                      </StopClick>
                    </TableCell>
                  </TableRow>
                );
              })}
              {rows.length === 0 && (
                <EmptyRow colSpan={10}>No quotations in this view.</EmptyRow>
              )}
            </TableBody>
          </Table>
        </Scroller>
      </Panel>

      <QuoteDrawer id={selected} onClose={() => setSelected(null)} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Approval route"
          description="Applied when margin falls below the floor"
        >
          <Timeline
            steps={[
              {
                title: "Estimator prepared",
                meta: "Jean-Paul · 04 Aug, 09:12",
                state: "done",
              },
              {
                title: "Unit head — margin exception",
                meta: "Waiting since 04 Aug, 09:40",
                state: "now",
              },
              {
                title: "Sent to client",
                meta: "Email + WhatsApp with an approve link",
                state: "todo",
              },
              {
                title: "Client approves online",
                meta: "Becomes a works order automatically",
                state: "todo",
              },
            ]}
          />
        </Panel>

        <Panel
          title="What the client receives"
          description="Your letterhead, their language"
        >
          <List>
            {[
              {
                t: "PDF in English or French",
                m: "Item, specification, quantity break, delivery date, payment terms, validity.",
              },
              {
                t: "Approve or ask for a change",
                m: "One tap. An approval opens the works order and the payment request in the same second.",
              },
              {
                t: "Repeat orders in two clicks",
                m: "Past jobs come back priced at today's material cost, not last year's.",
              },
            ].map((c) => (
              <ListItem key={c.t} title={c.t} description={c.m} />
            ))}
          </List>
        </Panel>

        <Panel title="Why quotes are lost" description="Last 90 days, by reason code">
          <div className="flex flex-col gap-2.5">
            {lostReasons.map((r, i) => (
              <Meter
                key={r.reason}
                label={r.reason}
                value={r.pct}
                tone={i === 0 ? "idle" : i < 3 ? "setup" : "primary"}
                labelWidth="w-32"
              />
            ))}
          </div>
          <div className="mt-3">
            <Note>
              Nearly a quarter of losses are <b>lead time</b>, not price — and
              lead time is a scheduling problem you can fix without cutting a
              dollar of margin.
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

function QuoteDrawer({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { quotes, orders, inquiries, setQuoteStatus, reviseQuote } = useStore();

  const q = quotes.find((x) => x.id === id);
  if (!q) return null;

  const margin = (q.value - q.cost) / q.value;
  const days = daysBetween(TODAY, parseDate(q.validTill));
  const order = orders.find((o) => o.quoteId === q.id);
  const inquiry = inquiries.find((i) => i.id === q.inquiryId);

  return (
    <Modal
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      eyebrow={`${q.id} · version ${q.version}`}
      title={q.client}
      subtitle={q.job}
      status={
        <>
          <StatusChip tone={tone[q.status]} dot>
            {q.status}
          </StatusChip>
          <StatusChip tone={margin >= 0.3 ? "run" : "setup"}>
            {(margin * 100).toFixed(0)}% margin
          </StatusChip>
        </>
      }
      actions={
        <>
          {q.status === "Draft" && (
            <Button
              onClick={() => {
                setQuoteStatus(q.id, "Sent");
                toast.success(`${q.id} sent to ${q.client}`, {
                  description: "PDF on email and WhatsApp, with an approve link.",
                });
              }}
            >
              Send to client
            </Button>
          )}
          {q.status !== "Approved" && (
            <Button
              variant={q.status === "Draft" ? "outline" : "default"}
              onClick={() => {
                const existing = orders.find((o) => o.quoteId === q.id);
                setQuoteStatus(q.id, "Approved");
                toast.success(`${q.id} approved`, {
                  description: existing
                    ? `${existing.id} is already on the floor — no duplicate raised.`
                    : `Works order opened for ${q.client}.`,
                  action: {
                    label: "See order",
                    onClick: () => router.push("/orders"),
                  },
                });
                onClose();
              }}
            >
              Mark approved
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              reviseQuote(q.id);
              toast(`${q.id} revised to v${q.version + 1}`, {
                description: "Previous version kept for the audit trail.",
              });
            }}
          >
            Raise a revision
          </Button>
        </>
      }
    >
      <DetailFacts
        items={[
          { label: "Quoted value", value: money(q.value) },
          { label: "Cost to make", value: money(q.cost) },
          { label: "Payment terms", value: q.terms },
          {
            label: "Valid till",
            value: (
              <span className={days <= 3 ? "text-idle" : undefined}>
                {formatDate(q.validTill)}
                {q.status === "Sent" &&
                  ` · ${days <= 0 ? "expired" : `${days} d left`}`}
              </span>
            ),
          },
        ]}
      />

      <DetailSection title="Where the money goes">
        <div className="overflow-hidden rounded-lg border">
          <div className="flex h-8">
            <div
              className="flex items-center justify-center bg-muted text-[11px] font-medium"
              style={{ width: `${(q.cost / q.value) * 100}%` }}
            >
              Cost
            </div>
            <div
              className="flex items-center justify-center bg-run/20 text-[11px] font-medium text-run"
              style={{ width: `${margin * 100}%` }}
            >
              Margin
            </div>
          </div>
        </div>
        <KeyValue label="Cost to make" value={money(q.cost)} />
        <KeyValue
          label="Gross margin"
          value={`${money(q.value - q.cost)} · ${(margin * 100).toFixed(1)}%`}
          tone={margin >= 0.3 ? "run" : "idle"}
        />
        {margin < 0.3 && (
          <Note tone="setup">
            Below the 30% floor — this one needs the unit head&apos;s sign-off
            before it goes out.
          </Note>
        )}
      </DetailSection>

      <DetailSection title="Trail">
        <Timeline
          steps={[
            {
              title: inquiry ? `Inquiry ${inquiry.id}` : "Inquiry",
              meta: inquiry
                ? `${inquiry.source} · received ${formatDate(inquiry.received)}`
                : "Raised directly on the quotation desk",
              state: "done",
            },
            {
              title: `Quotation raised — v${q.version}`,
              meta: `${money(q.value)} · ${q.terms}`,
              state: "done",
            },
            {
              title: "Sent to client",
              meta:
                q.status === "Draft"
                  ? "Not sent yet"
                  : `Valid till ${formatDate(q.validTill)}`,
              state: q.status === "Draft" ? "todo" : "done",
            },
            {
              title: q.status === "Lost" ? "Lost" : "Client approval",
              meta:
                q.status === "Lost"
                  ? (q.lostReason ?? "Reason recorded")
                  : q.status === "Approved"
                    ? "Approved"
                    : "Awaiting a reply",
              state:
                q.status === "Approved"
                  ? "done"
                  : q.status === "Lost"
                    ? "todo"
                    : "now",
            },
            {
              title: order ? `Works order ${order.id}` : "Works order",
              meta: order
                ? `${order.stage} · due ${formatDate(order.due)}`
                : "Opens the moment the client approves",
              state: order ? "now" : "todo",
            },
          ]}
        />
      </DetailSection>

      {q.lostReason && (
        <Note tone="idle">
          <b>Lost:</b> {q.lostReason}. Recorded against the client so the pattern
          shows up in the loss analysis.
        </Note>
      )}
    </Modal>
  );
}
