"use client";

// One in-memory store for the whole prototype, so an action on one screen is
// visible on every other one: approving a quote creates a works order, taking a
// payment releases the dispatch gate, scheduling a job changes utilisation.

import * as React from "react";
import {
  machines,
  seedAutomations,
  seedCrews,
  seedInquiries,
  seedJobs,
  seedOperators,
  seedOrders,
  seedQueue,
  seedQuotes,
  seedShipments,
  seedStock,
  type Automation,
  type Crew,
  type Inquiry,
  type InquiryStatus,
  type Job,
  type Order,
  type PaymentTerms,
  type ProductionStage,
  type QueuedJob,
  type Quote,
  type QuoteStatus,
  type Shipment,
  type StockItem,
} from "./data";

export type ChatMessage = { id: string; from: "client" | "desk"; text: string };

type State = {
  inquiries: Inquiry[];
  quotes: Quote[];
  orders: Order[];
  jobs: Job[];
  queue: QueuedJob[];
  stock: StockItem[];
  shipments: Shipment[];
  automations: Automation[];
  crews: Crew[];
  chat: ChatMessage[];
};

type Store = State & {
  operators: typeof seedOperators;
  utilisation: Record<string, number>;
  idleHours: number;
  bookedHours: number;
  availableHours: number;
  addInquiry: (i: Omit<Inquiry, "id" | "received" | "status">) => string;
  setInquiryStatus: (id: string, status: InquiryStatus, note?: string) => void;
  convertInquiry: (id: string) => string | null;
  addQuote: (q: Omit<Quote, "id" | "version" | "status">) => string;
  setQuoteStatus: (id: string, status: QuoteStatus, lostReason?: string) => void;
  reviseQuote: (id: string) => void;
  recordPayment: (orderId: string, amount: number) => void;
  setOrderStage: (orderId: string, stage: ProductionStage) => void;
  scheduleJob: (queueId: string, machineId: string, start: number) => void;
  moveJob: (jobId: string, machineId: string) => void;
  receiveStock: (itemId: string, qty: number) => void;
  issueStock: (itemId: string, qty: number) => void;
  toggleAutomation: (id: string) => void;
  setCrewState: (id: string, state: Crew["state"]) => void;
  sendChat: (text: string) => void;
  reset: () => void;
};

const StoreContext = React.createContext<Store | null>(null);

const initial: State = {
  inquiries: seedInquiries,
  quotes: seedQuotes,
  orders: seedOrders,
  jobs: seedJobs,
  queue: seedQueue,
  stock: seedStock,
  shipments: seedShipments,
  automations: seedAutomations,
  crews: seedCrews,
  chat: [
    { id: "c1", from: "client", text: "Bonjour, where is our banner order?" },
    {
      id: "c2",
      from: "desk",
      text: "Bonjour M. Kabila. Order WO-8841 — 60 pull-up banners, printing finished, 60 of 74 items complete. Quality check tomorrow, delivery on the 22nd as promised.",
    },
  ],
};

let counter = 100;
const nextId = (prefix: string) => `${prefix}-${++counter}`;

const STORAGE_KEY = "northstar-erp-state";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<State>(initial);

  // Restore after mount, never during render — the server and the first client
  // paint must agree, or React throws a hydration mismatch.
  const hydrated = React.useRef(false);

  React.useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setState({ ...initial, ...JSON.parse(saved) });
    } catch {
      // corrupted or unavailable storage — the seed data is a fine fallback
    }
    hydrated.current = true;
  }, []);

  React.useEffect(() => {
    // Until something has actually changed, `state` is still the seed object.
    // Writing it here would overwrite a restored session with seed data.
    if (!hydrated.current || state === initial) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // quota or private mode — the demo still works, it just will not persist
    }
  }, [state]);

  const patch = React.useCallback(
    (fn: (s: State) => Partial<State>) => setState((s) => ({ ...s, ...fn(s) })),
    []
  );

  /* ---------------- derived: machine load ---------------- */
  const { utilisation, idleHours, bookedHours, availableHours } =
    React.useMemo(() => {
      const util: Record<string, number> = {};
      let booked = 0;
      let available = 0;
      for (const m of machines) {
        const hours = state.jobs
          .filter((j) => j.machineId === m.id)
          .reduce((s, j) => s + j.hours, 0);
        util[m.id] = Math.min(hours / m.shiftHours, 1);
        booked += hours;
        available += m.shiftHours;
      }
      return {
        utilisation: util,
        bookedHours: booked,
        availableHours: available,
        idleHours: available - booked,
      };
    }, [state.jobs]);

  /* ---------------- actions ---------------- */

  const addInquiry: Store["addInquiry"] = (i) => {
    const id = nextId("INQ");
    patch((s) => ({
      inquiries: [
        {
          ...i,
          id,
          received: new Date().toISOString().slice(0, 10),
          status: "New",
        },
        ...s.inquiries,
      ],
    }));
    return id;
  };

  const setInquiryStatus: Store["setInquiryStatus"] = (id, status, note) =>
    patch((s) => ({
      inquiries: s.inquiries.map((i) =>
        i.id === id ? { ...i, status, note: note ?? i.note } : i
      ),
    }));

  const convertInquiry: Store["convertInquiry"] = (id) => {
    const inq = state.inquiries.find((i) => i.id === id);
    if (!inq) return null;
    const quoteId = nextId("Q");
    patch((s) => ({
      quotes: [
        {
          id: quoteId,
          version: 1,
          inquiryId: inq.id,
          client: inq.client,
          job: inq.requirement,
          value: inq.value,
          cost: Math.round(inq.value * 0.62),
          terms: inq.source === "Group" ? "On account" : "50 / 50",
          validTill: inq.wantedBy,
          status: "Draft",
        },
        ...s.quotes,
      ],
      inquiries: s.inquiries.map((i) =>
        i.id === id ? { ...i, status: "Quoted" as InquiryStatus } : i
      ),
    }));
    return quoteId;
  };

  const addQuote: Store["addQuote"] = (q) => {
    const id = nextId("Q");
    patch((s) => ({
      quotes: [{ ...q, id, version: 1, status: "Draft" }, ...s.quotes],
    }));
    return id;
  };

  const setQuoteStatus: Store["setQuoteStatus"] = (id, status, lostReason) => {
    const quote = state.quotes.find((q) => q.id === id);
    patch((s) => {
      const quotes = s.quotes.map((q) =>
        q.id === id ? { ...q, status, lostReason } : q
      );
      // Approving a quote opens the works order — the same second, as promised.
      if (status === "Approved" && quote && !s.orders.some((o) => o.quoteId === id)) {
        const terms: PaymentTerms = quote.terms;
        return {
          quotes,
          orders: [
            {
              id: nextId("WO"),
              quoteId: id,
              client: quote.client,
              job: quote.job,
              value: quote.value,
              paid: 0,
              terms,
              stage: "Queued" as ProductionStage,
              due: quote.validTill,
              destination: "To be confirmed",
            },
            ...s.orders,
          ],
        };
      }
      return { quotes };
    });
  };

  const reviseQuote: Store["reviseQuote"] = (id) =>
    patch((s) => ({
      quotes: s.quotes.map((q) =>
        q.id === id ? { ...q, version: q.version + 1, status: "Draft" } : q
      ),
    }));

  const recordPayment: Store["recordPayment"] = (orderId, amount) =>
    patch((s) => ({
      orders: s.orders.map((o) =>
        o.id === orderId
          ? { ...o, paid: Math.min(o.paid + amount, o.value) }
          : o
      ),
    }));

  const setOrderStage: Store["setOrderStage"] = (orderId, stage) =>
    patch((s) => ({
      orders: s.orders.map((o) => (o.id === orderId ? { ...o, stage } : o)),
    }));

  const scheduleJob: Store["scheduleJob"] = (queueId, machineId, start) =>
    patch((s) => {
      const q = s.queue.find((x) => x.id === queueId);
      if (!q) return {};
      return {
        queue: s.queue.filter((x) => x.id !== queueId),
        jobs: [
          ...s.jobs,
          {
            id: nextId("J"),
            orderId: q.orderId,
            label: q.label,
            machineId,
            start,
            hours: q.hours,
            kind: "run" as const,
          },
        ],
      };
    });

  const moveJob: Store["moveJob"] = (jobId, machineId) =>
    patch((s) => ({
      jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, machineId } : j)),
    }));

  const receiveStock: Store["receiveStock"] = (itemId, qty) =>
    patch((s) => ({
      stock: s.stock.map((i) =>
        i.id === itemId ? { ...i, inHand: i.inHand + qty } : i
      ),
    }));

  const issueStock: Store["issueStock"] = (itemId, qty) =>
    patch((s) => ({
      stock: s.stock.map((i) =>
        i.id === itemId
          ? {
              ...i,
              inHand: Math.max(i.inHand - qty, 0),
              committed: Math.max(i.committed - qty, 0),
            }
          : i
      ),
    }));

  const toggleAutomation: Store["toggleAutomation"] = (id) =>
    patch((s) => ({
      automations: s.automations.map((a) =>
        a.id === id ? { ...a, on: !a.on } : a
      ),
    }));

  const setCrewState: Store["setCrewState"] = (id, crewState) =>
    patch((s) => ({
      crews: s.crews.map((c) => (c.id === id ? { ...c, state: crewState } : c)),
    }));

  const sendChat: Store["sendChat"] = (text) => {
    const reply = draftReply(text, state);
    patch((s) => ({
      chat: [
        ...s.chat,
        { id: nextId("c"), from: "client", text },
        { id: nextId("c"), from: "desk", text: reply },
      ],
    }));
  };

  const reset = () => {
    counter = 100;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // nothing to clear
    }
    setState(initial);
  };

  const value: Store = {
    ...state,
    operators: seedOperators,
    utilisation,
    idleHours,
    bookedHours,
    availableHours,
    addInquiry,
    setInquiryStatus,
    convertInquiry,
    addQuote,
    setQuoteStatus,
    reviseQuote,
    recordPayment,
    setOrderStage,
    scheduleJob,
    moveJob,
    receiveStock,
    issueStock,
    toggleAutomation,
    setCrewState,
    sendChat,
    reset,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/**
 * Stand-in for the WhatsApp desk. Real deployment routes this to the model with
 * the order book as context; here it answers from the same store the rest of
 * the screens read, so the replies stay true to the data on screen.
 */
function draftReply(text: string, s: State): string {
  const q = text.toLowerCase();
  const mentioned = s.orders.find((o) => q.includes(o.id.toLowerCase()));

  if (mentioned) {
    const balance = mentioned.value - mentioned.paid;
    return `${mentioned.id} — ${mentioned.job}. Stage: ${mentioned.stage.toLowerCase()}, due ${mentioned.due}.${
      balance > 0
        ? ` Balance outstanding is $${balance.toLocaleString()}.`
        : " Fully paid."
    }`;
  }
  if (/status|where|track|when/.test(q)) {
    const live = s.orders.filter((o) => o.stage !== "Dispatched");
    return `You have ${live.length} live orders. The next one out is ${live[0]?.id ?? "—"} — ${live[0]?.job ?? ""}, ${live[0]?.stage.toLowerCase() ?? ""}, due ${live[0]?.due ?? ""}.`;
  }
  if (/price|cost|quote|how much/.test(q)) {
    return "I can price that from the rate card. Tell me the item and quantity — group companies carry the standing 10% discount, and the T-shirt and mug floors are 50 pieces.";
  }
  if (/pay|invoice|balance/.test(q)) {
    const owed = s.orders.reduce((t, o) => t + (o.value - o.paid), 0);
    return `Outstanding across all your orders is $${owed.toLocaleString()}. I can send the statement and a payment link now.`;
  }
  if (/add|more|extra/.test(q)) {
    return "Yes — extra pieces at the same specification print in the same setup, so only material and press time are added. Shall I send a revised quotation?";
  }
  return "Noted. I have passed this to Jean-Paul on the sales desk — he will confirm within the hour. Anything else I can check on your orders meanwhile?";
}
