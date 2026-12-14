"use client";

import * as React from "react";
import { SendIcon } from "lucide-react";
import { toast } from "sonner";

import {
  KeyValue,
  Note,
  PageHeader,
  Panel,
  StatusChip,
  Timeline,
} from "@/components/kit";
import { List, ListItem } from "@/components/list";
import { Dropdown } from "@/components/dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, money, type ProductionStage } from "@/lib/data";
import { useStore } from "@/lib/store";

const ORDER_OF_STAGES: ProductionStage[] = [
  "Queued",
  "Printing",
  "Finishing",
  "Quality check",
  "Ready",
  "Dispatched",
];

export default function Portal() {
  const { orders, chat, sendChat, recordPayment } = useStore();
  const [orderId, setOrderId] = React.useState(orders[0]?.id ?? "");
  const [draft, setDraft] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const order = orders.find((o) => o.id === orderId) ?? orders[0];
  const stageIndex = order ? ORDER_OF_STAGES.indexOf(order.stage) : 0;
  const balance = order ? order.value - order.paid : 0;

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [chat.length]);

  const steps = [
    {
      title: "Quotation approved",
      meta: order ? `${money(order.value)} · ${order.quoteId}` : "",
      state: "done" as const,
    },
    {
      title: order && order.paid > 0 ? "Advance received" : "Advance pending",
      meta: order ? money(order.paid) : "",
      state: (order && order.paid > 0 ? "done" : "todo") as "done" | "todo",
    },
    ...ORDER_OF_STAGES.slice(1).map((s, i) => ({
      title: s === "Dispatched" ? "Delivered" : s,
      meta:
        s === order?.stage
          ? "Now"
          : i + 1 < stageIndex
            ? "Complete"
            : `Expected ${order ? formatDate(order.due) : ""}`,
      state: (i + 1 < stageIndex
        ? "done"
        : i + 1 === stageIndex
          ? "now"
          : "todo") as "done" | "now" | "todo",
    })),
  ];

  return (
    <>
      <PageHeader
        title="Client portal & WhatsApp desk"
        lede="Clients stop phoning to ask where their job is, because they can see it. Your own installation team uses the same screen from the site."
        actions={
          <Dropdown
            value={orderId}
            onChange={setOrderId}
            options={orders.map((o) => ({
              value: o.id,
              label: `${o.id} — ${o.client}`,
              description: o.job,
            }))}
            aria-label="Order"
            className="w-72"
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Client view"
          description="Web and mobile — no app to install"
        >
          <div className="mx-auto w-full max-w-[320px] rounded-3xl border p-2.5 shadow-sm">
            <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted-foreground">
                  {order?.id}
                </span>
                <StatusChip tone="run" dot>
                  {order?.stage}
                </StatusChip>
              </div>
              <div className="display text-base">{order?.job}</div>
              <Timeline steps={steps} />
              <Button
                className="w-full"
                disabled={balance <= 0}
                onClick={() => {
                  if (!order) return;
                  recordPayment(order.id, balance);
                  toast.success(`${money(balance)} received from ${order.client}`, {
                    description: "Dispatch gate open — the job can leave.",
                  });
                }}
              >
                {balance > 0 ? `Pay balance ${money(balance)}` : "Fully paid"}
              </Button>
            </div>
          </div>
        </Panel>

        <Panel
          title="WhatsApp desk"
          description="Routine questions answered from the live order book; anything unusual goes to a person"
        >
          <div className="flex h-[420px] flex-col rounded-2xl border bg-muted/40">
            <div
              ref={scrollRef}
              className="flex flex-1 flex-col gap-2 overflow-y-auto p-3"
            >
              {chat.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed ${
                    m.from === "client"
                      ? "self-start rounded-bl-sm border bg-background"
                      : "self-end rounded-br-sm bg-primary text-primary-foreground"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form
              className="flex gap-2 border-t p-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                sendChat(draft.trim());
                setDraft("");
              }}
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ask about an order, a price, a balance…"
                aria-label="Message the desk"
              />
              <Button type="submit" size="icon" aria-label="Send">
                <SendIcon />
              </Button>
            </form>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              "Where is WO-8841?",
              "How much for 500 mugs?",
              "What is my balance?",
            ].map((s) => (
              <Button
                key={s}
                variant="outline"
                size="xs"
                onClick={() => sendChat(s)}
              >
                {s}
              </Button>
            ))}
          </div>
        </Panel>

        <Panel title="What it saves" description="Measured over the first quarter">
          <Tabs defaultValue="numbers">
            <TabsList className="w-full">
              <TabsTrigger value="numbers">Numbers</TabsTrigger>
              <TabsTrigger value="reach">Reach</TabsTrigger>
            </TabsList>
            <TabsContent value="numbers" className="pt-3">
              <KeyValue label='"Where is my job" calls' value="−71%" tone="run" />
              <KeyValue label="Answered outside office hours" value="63%" />
              <KeyValue label="Handled without a human" value="78%" />
              <KeyValue label="Median first reply" value="40 sec" />
            </TabsContent>
            <TabsContent value="reach" className="pt-3">
              <KeyValue label="French" value="Default" />
              <KeyValue label="English" value="Default" />
              <KeyValue label="Lingala" value="Optional, for the floor" />
              <KeyValue label="Channels" value="WhatsApp, web, email" />
            </TabsContent>
          </Tabs>
          <List className="mt-3">
            <ListItem
              title="Clients upload artwork here"
              description="Files land against the job with the preflight already run — wrong resolution or missing bleed is caught before the press."
            />
            <ListItem
              title="Crews use the same portal"
              description="Job card, site photos, client signature. No separate app to maintain."
            />
          </List>
          <div className="mt-3">
            <Note>
              The desk answers from the same order book these screens read — so a
              status it quotes is the status on the floor.
            </Note>
          </div>
        </Panel>
      </div>
    </>
  );
}
