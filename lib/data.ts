// Seed data for the Northstar Print & Media ERP prototype.
// Numbers come from the client meeting: 11 machine groups, 30 production +
// 20 installation staff, group companies billed at a 10% discount, MOQ floors
// per item, imports from Guangzhou with long lead times.

export const TODAY = new Date(2026, 7, 4); // 4 August 2026

export type Source = "Group" | "Corporate" | "Referral";
export type InquiryStatus =
  | "New"
  | "Estimating"
  | "Quoted"
  | "Approved"
  | "Lost";
export type QuoteStatus = "Draft" | "Sent" | "Approved" | "Lost";
export type PaymentTerms =
  | "Advance"
  | "50 / 50"
  | "Cash on delivery"
  | "On account";
export type ProductionStage =
  | "Queued"
  | "Printing"
  | "Finishing"
  | "Quality check"
  | "Ready"
  | "Dispatched";

export type Machine = {
  id: string;
  name: string;
  group: string;
  ratePerHour: number;
  shiftHours: number;
  colour: string; // css var name used for the gantt chip
};

export const machines: Machine[] = [
  { id: "UV1", name: "UV Flatbed 1", group: "UV flatbed", ratePerHour: 24, shiftHours: 12, colour: "primary" },
  { id: "UV2", name: "UV Flatbed 2", group: "UV flatbed", ratePerHour: 24, shiftHours: 12, colour: "primary" },
  { id: "UV3", name: "UV Flatbed 3", group: "UV flatbed", ratePerHour: 24, shiftHours: 12, colour: "primary" },
  { id: "LF1", name: "Large format 1", group: "Large format", ratePerHour: 14, shiftHours: 12, colour: "press" },
  { id: "LF2", name: "Large format 2–6", group: "Large format", ratePerHour: 14, shiftHours: 12, colour: "press" },
  { id: "ECO", name: "Eco-solvent + cut", group: "Solvent", ratePerHour: 12, shiftHours: 12, colour: "run" },
  { id: "SOL", name: "Solvent + plotter", group: "Solvent", ratePerHour: 12, shiftHours: 12, colour: "run" },
  { id: "DTF", name: "DTF printer", group: "DTF", ratePerHour: 18, shiftHours: 12, colour: "setup" },
  { id: "UDT", name: "UV DTF", group: "DTF", ratePerHour: 18, shiftHours: 12, colour: "setup" },
  { id: "CNC", name: "CNC router", group: "Cutting", ratePerHour: 26, shiftHours: 12, colour: "idle" },
  { id: "LAS", name: "Laser cutter", group: "Cutting", ratePerHour: 22, shiftHours: 12, colour: "idle" },
  { id: "OFF", name: "Baby offset A3", group: "Offset", ratePerHour: 16, shiftHours: 12, colour: "muted-foreground" },
  { id: "LAM", name: "Roll lamination", group: "Finishing", ratePerHour: 9, shiftHours: 12, colour: "muted-foreground" },
];

export const machineById = (id: string) => machines.find((m) => m.id === id);

/* ------------------------------------------------------------------ */
/* Costing engine parameters — these drive the live estimator          */
/* ------------------------------------------------------------------ */

export const rates = {
  inkCmykPerMl: 0.062,
  inkWhitePerMl: 0.071,
  dtfFilmPerSqm: 1.35,
  powderPerSqm: 0.48,
  labourPerHour: 3.4,
  overheadPerHour: 9.5,
  deliveryFlat: 45,
  groupDiscount: 0.1, // the standing 10% for Atlas group companies
  marginFloor: 0.3,
};

export type CostingItem = {
  id: string;
  label: string;
  unit: string;
  machineId: string;
  moq: number;
  substrateCost: number; // per piece / per m²
  substrateLabel: string;
  filmSqmPerUnit: number;
  inkCmykMl: number;
  inkWhiteMl: number;
  powderSqmPerUnit: number;
  hoursPer100: number;
  operators: number;
  setupCost: number;
  packingPerUnit: number;
  wastagePct: number;
  groupPrice: number; // published rate card
  outsidePrice: number;
};

export const costingItems: CostingItem[] = [
  {
    id: "tshirt-dtf",
    label: "T-shirt — DTF transfer",
    unit: "piece",
    machineId: "DTF",
    moq: 50,
    substrateCost: 2.1,
    substrateLabel: "Blank T-shirt 180gsm",
    filmSqmPerUnit: 0.19,
    inkCmykMl: 6.1,
    inkWhiteMl: 9.4,
    powderSqmPerUnit: 0.19,
    hoursPer100: 1.4,
    operators: 2,
    setupCost: 16,
    packingPerUnit: 0.14,
    wastagePct: 3.5,
    groupPrice: 5.39,
    outsidePrice: 7.2,
  },
  {
    id: "tshirt-emb",
    label: "T-shirt — embroidery",
    unit: "piece",
    machineId: "DTF",
    moq: 25,
    substrateCost: 2.1,
    substrateLabel: "Blank T-shirt 180gsm",
    filmSqmPerUnit: 0,
    inkCmykMl: 0,
    inkWhiteMl: 0,
    powderSqmPerUnit: 0,
    hoursPer100: 3.2,
    operators: 2,
    setupCost: 28,
    packingPerUnit: 0.14,
    wastagePct: 2.5,
    groupPrice: 8.1,
    outsidePrice: 10.8,
  },
  {
    id: "mug",
    label: "Ceramic mug — full wrap",
    unit: "piece",
    machineId: "UDT",
    moq: 50,
    substrateCost: 1.05,
    substrateLabel: "Ceramic mug 11oz",
    filmSqmPerUnit: 0.08,
    inkCmykMl: 3.4,
    inkWhiteMl: 4.2,
    powderSqmPerUnit: 0,
    hoursPer100: 1.1,
    operators: 1,
    setupCost: 12,
    packingPerUnit: 0.22,
    wastagePct: 4,
    groupPrice: 5,
    outsidePrice: 7.5,
  },
  {
    id: "flex",
    label: "Flex banner",
    unit: "m²",
    machineId: "LF1",
    moq: 5,
    substrateCost: 1.85,
    substrateLabel: "Flex 440gsm",
    filmSqmPerUnit: 0,
    inkCmykMl: 12,
    inkWhiteMl: 0,
    powderSqmPerUnit: 0,
    hoursPer100: 4.5,
    operators: 1,
    setupCost: 10,
    packingPerUnit: 0.05,
    wastagePct: 5,
    groupPrice: 6.3,
    outsidePrice: 8.4,
  },
  {
    id: "acp",
    label: "ACP signage panel",
    unit: "m²",
    machineId: "UV1",
    moq: 1,
    substrateCost: 15.6,
    substrateLabel: "ACP sheet 3mm",
    filmSqmPerUnit: 0,
    inkCmykMl: 22,
    inkWhiteMl: 14,
    powderSqmPerUnit: 0,
    hoursPer100: 32,
    operators: 2,
    setupCost: 35,
    packingPerUnit: 1.2,
    wastagePct: 9,
    groupPrice: 41,
    outsidePrice: 54,
  },
  {
    id: "acrylic",
    label: "Acrylic laser letter",
    unit: "piece",
    machineId: "LAS",
    moq: 4,
    substrateCost: 6.75,
    substrateLabel: "Cast acrylic 5mm",
    filmSqmPerUnit: 0,
    inkCmykMl: 0,
    inkWhiteMl: 0,
    powderSqmPerUnit: 0,
    hoursPer100: 46,
    operators: 1,
    setupCost: 22,
    packingPerUnit: 0.9,
    wastagePct: 6,
    groupPrice: 22.5,
    outsidePrice: 30,
  },
  {
    id: "diary",
    label: "Diary — one colour",
    unit: "piece",
    machineId: "OFF",
    moq: 100,
    substrateCost: 3.4,
    substrateLabel: "Diary blank + board",
    filmSqmPerUnit: 0,
    inkCmykMl: 1.2,
    inkWhiteMl: 0,
    powderSqmPerUnit: 0,
    hoursPer100: 0.9,
    operators: 2,
    setupCost: 24,
    packingPerUnit: 0.18,
    wastagePct: 3,
    groupPrice: 5.6,
    outsidePrice: 7.4,
  },
];

export type CostLine = { label: string; basis: string; perUnit: number; total: number };
export type Costing = {
  lines: CostLine[];
  totalCost: number;
  costPerUnit: number;
  margin: number;
  discount: number;
  price: number;
  pricePerUnit: number;
  marginPct: number;
  pressHours: number;
  belowMoq: boolean;
};

export function computeCosting(opts: {
  item: CostingItem;
  qty: number;
  isGroup: boolean;
  marginPct: number; // 0–1
  wastagePct?: number;
  deliveryTrips?: number;
}): Costing {
  const { item, qty, isGroup } = opts;
  const wastagePct = opts.wastagePct ?? item.wastagePct;
  const trips = opts.deliveryTrips ?? 1;
  const machine = machineById(item.machineId)!;
  const pressHours = (qty / 100) * item.hoursPer100;

  const line = (label: string, basis: string, total: number): CostLine => ({
    label,
    basis,
    total,
    perUnit: qty > 0 ? total / qty : 0,
  });

  const substrate = item.substrateCost * qty;
  const film = item.filmSqmPerUnit * qty * rates.dtfFilmPerSqm;
  const inkC = item.inkCmykMl * qty * rates.inkCmykPerMl;
  const inkW = item.inkWhiteMl * qty * rates.inkWhitePerMl;
  const powder = item.powderSqmPerUnit * qty * rates.powderPerSqm;
  const press = pressHours * machine.ratePerHour;
  const labour = pressHours * item.operators * rates.labourPerHour;
  const setup = item.setupCost;
  const materialBase = substrate + film + inkC + inkW + powder;
  const wastage = (materialBase * wastagePct) / 100;
  const packing = item.packingPerUnit * qty;
  const delivery = rates.deliveryFlat * trips;
  const overhead = pressHours * rates.overheadPerHour;

  const lines: CostLine[] = [
    line(item.substrateLabel, `Stock issue, FIFO · $${item.substrateCost.toFixed(2)}/${item.unit}`, substrate),
    ...(film > 0 ? [line("DTF film", `${(item.filmSqmPerUnit * qty).toFixed(2)} m² at $${rates.dtfFilmPerSqm}/m²`, film)] : []),
    ...(inkC > 0 ? [line("Ink — CMYK", `${(item.inkCmykMl * qty).toFixed(0)} ml at $${rates.inkCmykPerMl}/ml`, inkC)] : []),
    ...(inkW > 0 ? [line("Ink — white base", `${(item.inkWhiteMl * qty).toFixed(0)} ml at $${rates.inkWhitePerMl}/ml`, inkW)] : []),
    ...(powder > 0 ? [line("Hot-melt powder", `${(item.powderSqmPerUnit * qty).toFixed(2)} m²`, powder)] : []),
    line("Press hour", `${pressHours.toFixed(1)} h on ${machine.name} at $${machine.ratePerHour}/h`, press),
    line("Operator", `${item.operators} × ${pressHours.toFixed(1)} h at $${rates.labourPerHour}/h`, labour),
    line("Setup & make-ready", "Fixed per job", setup),
    line("Wastage allowance", `${wastagePct}% of material`, wastage),
    line("Packing", `$${item.packingPerUnit.toFixed(2)} per ${item.unit}`, packing),
    line("Delivery", `${trips} trip${trips > 1 ? "s" : ""} at $${rates.deliveryFlat}`, delivery),
    line("Factory overhead", `Absorbed on ${pressHours.toFixed(1)} press hours`, overhead),
  ];

  const totalCost = lines.reduce((s, l) => s + l.total, 0);
  const margin = totalCost * opts.marginPct;
  const beforeDiscount = totalCost + margin;
  const discount = isGroup ? beforeDiscount * rates.groupDiscount : 0;
  const price = beforeDiscount - discount;

  return {
    lines,
    totalCost,
    costPerUnit: qty > 0 ? totalCost / qty : 0,
    margin,
    discount,
    price,
    pricePerUnit: qty > 0 ? price / qty : 0,
    marginPct: price > 0 ? (price - totalCost) / price : 0,
    pressHours,
    belowMoq: qty < item.moq,
  };
}

/* ------------------------------------------------------------------ */
/* Records                                                             */
/* ------------------------------------------------------------------ */

export type Inquiry = {
  id: string;
  client: string;
  source: Source;
  requirement: string;
  process: string;
  value: number;
  wantedBy: string; // ISO date
  received: string;
  status: InquiryStatus;
  machineId: string;
  note?: string;
};

export const seedInquiries: Inquiry[] = [
  { id: "INQ-4471", client: "Atlas Mining", source: "Group", requirement: "1,200 safety signage boards, 3mm ACP, reflective", process: "UV flatbed + CNC", value: 28400, wantedBy: "2026-08-12", received: "2026-08-01", status: "Estimating", machineId: "UV1" },
  { id: "INQ-4468", client: "Riverline Breweries", source: "Corporate", requirement: "4,000 ceramic mugs, 4-colour wrap branding", process: "UV DTF", value: 22000, wantedBy: "2026-08-18", received: "2026-07-29", status: "Quoted", machineId: "UDT" },
  { id: "INQ-4465", client: "Unity Bank", source: "Corporate", requirement: "Branch rebrand — 14 fascia boards + 60 pull-up banners", process: "Large format + install", value: 19750, wantedBy: "2026-08-22", received: "2026-07-26", status: "Approved", machineId: "LF1" },
  { id: "INQ-4463", client: "Atlas Logistics", source: "Group", requirement: "300 hi-vis vests + 300 T-shirts, chest and back branding", process: "DTF + embroidery", value: 8900, wantedBy: "2026-08-15", received: "2026-07-30", status: "Estimating", machineId: "DTF" },
  { id: "INQ-4460", client: "Skyline Telecom", source: "Referral", requirement: "2 billboards 12×4m, print + install, Gombe", process: "Large format + crew", value: 14200, wantedBy: "2026-08-28", received: "2026-07-28", status: "New", machineId: "LF2" },
  { id: "INQ-4458", client: "Metro Market", source: "Referral", requirement: "Backlit acrylic letter signage, 8 pieces", process: "Laser + CNC", value: 6300, wantedBy: "2026-08-30", received: "2026-07-27", status: "Quoted", machineId: "LAS" },
  { id: "INQ-4455", client: "Atlas Foundation", source: "Group", requirement: "500 diaries + 500 pens, one-colour logo", process: "Baby offset", value: 4100, wantedBy: "2026-09-05", received: "2026-07-25", status: "New", machineId: "OFF" },
  { id: "INQ-4452", client: "Hotel Meridiem", source: "Corporate", requirement: "30 T-shirts, staff event", process: "DTF", value: 390, wantedBy: "2026-08-10", received: "2026-07-24", status: "New", machineId: "DTF", note: "Below the 50-piece MOQ" },
  { id: "INQ-4449", client: "Atlas Facilities", source: "Group", requirement: "Acrylic + ply cutting, 40 workstation panels", process: "CNC", value: 9600, wantedBy: "2026-08-14", received: "2026-07-23", status: "New", machineId: "CNC" },
  { id: "INQ-4446", client: "Equator Air", source: "Referral", requirement: "Vehicle wrap, 3 vans", process: "Eco-solvent + cut", value: 5400, wantedBy: "2026-09-02", received: "2026-07-22", status: "Lost", machineId: "ECO", note: "Lost on lead time" },
];

export type Quote = {
  id: string;
  version: number;
  inquiryId?: string;
  client: string;
  job: string;
  value: number;
  cost: number;
  terms: PaymentTerms;
  validTill: string;
  status: QuoteStatus;
  lostReason?: string;
};

export const seedQuotes: Quote[] = [
  { id: "Q-1191", version: 2, inquiryId: "INQ-4471", client: "Atlas Mining", job: "1,200 safety signage boards", value: 28400, cost: 16756, terms: "50 / 50", validTill: "2026-08-19", status: "Sent" },
  { id: "Q-1183", version: 1, inquiryId: "INQ-4468", client: "Riverline Breweries", job: "4,000 mugs, full wrap", value: 22000, cost: 9240, terms: "Advance", validTill: "2026-08-04", status: "Sent" },
  { id: "Q-1180", version: 3, inquiryId: "INQ-4465", client: "Unity Bank", job: "Branch rebrand — fascia + banners", value: 19750, cost: 11060, terms: "50 / 50", validTill: "2026-08-10", status: "Approved" },
  { id: "Q-1178", version: 1, inquiryId: "INQ-4463", client: "Atlas Logistics", job: "300 vests + 300 T-shirts", value: 8900, cost: 6986, terms: "On account", validTill: "2026-08-21", status: "Sent" },
  { id: "Q-1174", version: 2, inquiryId: "INQ-4460", client: "Skyline Telecom", job: "2 billboards + installation", value: 14200, cost: 8662, terms: "50 / 50", validTill: "2026-08-26", status: "Approved" },
  { id: "Q-1171", version: 1, inquiryId: "INQ-4449", client: "Atlas Facilities", job: "40 workstation panels, acrylic + ply", value: 9600, cost: 5760, terms: "On account", validTill: "2026-08-14", status: "Draft" },
  { id: "Q-1166", version: 1, inquiryId: "INQ-4455", client: "Atlas Foundation", job: "500 diaries, 500 pens", value: 4100, cost: 2870, terms: "On account", validTill: "2026-09-05", status: "Approved" },
  { id: "Q-1169", version: 1, inquiryId: "INQ-4458", client: "Metro Market", job: "Backlit acrylic letters ×8", value: 6300, cost: 4536, terms: "Cash on delivery", validTill: "2026-09-02", status: "Sent" },
  { id: "Q-1162", version: 1, client: "Equator Air", job: "Vehicle wrap, 3 vans", value: 5400, cost: 3510, terms: "50 / 50", validTill: "2026-07-30", status: "Lost", lostReason: "Lead time too long" },
  { id: "Q-1158", version: 2, client: "FreshMart", job: "Shelf signage, 220 pieces", value: 7800, cost: 5460, terms: "Advance", validTill: "2026-07-24", status: "Lost", lostReason: "Price too high" },
];

export type Order = {
  id: string;
  quoteId: string;
  client: string;
  job: string;
  value: number;
  paid: number;
  terms: PaymentTerms;
  stage: ProductionStage;
  due: string;
  invoicedOn?: string;
  needsInstall?: boolean;
  destination?: string;
};

export const seedOrders: Order[] = [
  { id: "WO-8841", quoteId: "Q-1180", client: "Unity Bank", job: "14 fascia + 60 pull-up banners", value: 19750, paid: 9875, terms: "50 / 50", stage: "Printing", due: "2026-08-22", needsInstall: true, destination: "Gombe branch" },
  { id: "WO-8839", quoteId: "Q-1191", client: "Atlas Mining", job: "1,200 signage boards", value: 28400, paid: 0, terms: "On account", stage: "Queued", due: "2026-08-12", destination: "Atlas site store" },
  { id: "WO-8836", quoteId: "Q-1183", client: "Riverline Breweries", job: "1,000 mugs — part 1 of 4", value: 5500, paid: 5500, terms: "Advance", stage: "Finishing", due: "2026-08-11", destination: "Limete depot" },
  { id: "WO-8832", quoteId: "Q-1169", client: "Metro Market", job: "Backlit acrylic letters ×8", value: 6300, paid: 0, terms: "Cash on delivery", stage: "Printing", due: "2026-08-30", needsInstall: true, destination: "Bandal store" },
  { id: "WO-8828", quoteId: "Q-1178", client: "Atlas Logistics", job: "300 vests + 300 T-shirts", value: 8900, paid: 8900, terms: "On account", stage: "Dispatched", due: "2026-08-01", invoicedOn: "2026-08-01", destination: "Atlas head office" },
  { id: "WO-8821", quoteId: "Q-1158", client: "Hotel Meridiem", job: "120 menu boards, laminated", value: 3240, paid: 1620, terms: "50 / 50", stage: "Dispatched", due: "2026-05-28", invoicedOn: "2026-05-28", destination: "Gombe" },
  { id: "WO-8849", quoteId: "Q-1166", client: "Atlas Foundation", job: "500 diaries, 500 pens", value: 4100, paid: 0, terms: "On account", stage: "Ready", due: "2026-09-05", destination: "Atlas head office" },
  { id: "WO-8853", quoteId: "Q-1174", client: "Skyline Telecom", job: "2 billboard skins, 12×4m", value: 14200, paid: 7100, terms: "50 / 50", stage: "Quality check", due: "2026-08-28", needsInstall: true, destination: "Blvd du 30 Juin" },
];

/* ------------------------------------------------------------------ */
/* Shop floor                                                          */
/* ------------------------------------------------------------------ */

export type Job = {
  id: string;
  orderId: string;
  label: string;
  machineId: string;
  start: number; // hour of day, 7–19
  hours: number;
  kind: "run" | "setup";
};

export const seedJobs: Job[] = [
  { id: "J1", orderId: "WO-8839", label: "Make-ready", machineId: "UV1", start: 7, hours: 0.8, kind: "setup" },
  { id: "J2", orderId: "WO-8839", label: "Signage boards", machineId: "UV1", start: 7.8, hours: 5.2, kind: "run" },
  { id: "J3", orderId: "WO-8844", label: "Make-ready", machineId: "UV1", start: 13, hours: 0.6, kind: "setup" },
  { id: "J4", orderId: "WO-8844", label: "ACP panels", machineId: "UV1", start: 13.6, hours: 4.4, kind: "run" },
  { id: "J5", orderId: "WO-8841", label: "Fascia boards", machineId: "UV2", start: 8, hours: 4, kind: "run" },
  { id: "J6", orderId: "WO-8846", label: "Acrylic plaques", machineId: "UV2", start: 14, hours: 3.4, kind: "run" },
  { id: "J7", orderId: "WO-8850", label: "Gift boxes", machineId: "UV3", start: 14, hours: 2.8, kind: "run" },
  { id: "J8", orderId: "WO-8841", label: "60 pull-up banners", machineId: "LF1", start: 7, hours: 6, kind: "run" },
  { id: "J9", orderId: "WO-8853", label: "Billboard skins", machineId: "LF1", start: 13.5, hours: 5, kind: "run" },
  { id: "J10", orderId: "WO-8847", label: "Flex banners ×12", machineId: "LF2", start: 7.5, hours: 4.4, kind: "run" },
  { id: "J11", orderId: "WO-8848", label: "Vehicle wrap", machineId: "LF2", start: 13.5, hours: 3.9, kind: "run" },
  { id: "J12", orderId: "WO-8845", label: "Vinyl decals", machineId: "ECO", start: 7, hours: 6.8, kind: "run" },
  { id: "J13", orderId: "WO-8851", label: "Window graphics", machineId: "ECO", start: 14.4, hours: 3.9, kind: "run" },
  { id: "J14", orderId: "WO-8847", label: "Site hoarding", machineId: "SOL", start: 10.6, hours: 5.7, kind: "run" },
  { id: "J15", orderId: "WO-8828", label: "300 T-shirts", machineId: "DTF", start: 7.9, hours: 4.7, kind: "run" },
  { id: "J16", orderId: "WO-8852", label: "300 vests", machineId: "DTF", start: 12.6, hours: 3.6, kind: "run" },
  { id: "J17", orderId: "WO-8836", label: "1,000 mugs", machineId: "UDT", start: 7, hours: 7.5, kind: "run" },
  { id: "J18", orderId: "WO-8832", label: "Acrylic letters", machineId: "LAS", start: 8.6, hours: 2.9, kind: "run" },
  { id: "J19", orderId: "WO-8849", label: "500 diaries", machineId: "OFF", start: 8.7, hours: 4.2, kind: "run" },
  { id: "J20", orderId: "WO-8841", label: "Banner lamination", machineId: "LAM", start: 9.6, hours: 3.9, kind: "run" },
  { id: "J21", orderId: "WO-8821", label: "Menu boards", machineId: "LAM", start: 14.3, hours: 3.1, kind: "run" },
];

export type QueuedJob = {
  id: string;
  orderId: string;
  client: string;
  label: string;
  processGroup: string;
  machineId: string;
  hours: number;
  promised: string;
};

export const seedQueue: QueuedJob[] = [
  { id: "QJ1", orderId: "WO-8854", client: "Atlas Facilities", label: "40 workstation panels", processGroup: "CNC — acrylic + ply cutting", machineId: "CNC", hours: 6.5, promised: "2026-08-14" },
  { id: "QJ2", orderId: "WO-8855", client: "Metro Market", label: "Acrylic letters, batch 2", processGroup: "Laser — acrylic", machineId: "LAS", hours: 3, promised: "2026-08-30" },
  { id: "QJ3", orderId: "WO-8856", client: "Skyline Telecom", label: "Billboard skins + lamination", processGroup: "Large format + lamination", machineId: "LF2", hours: 9, promised: "2026-08-28" },
  { id: "QJ4", orderId: "WO-8857", client: "Atlas Foundation", label: "500 diaries, part 2", processGroup: "Offset", machineId: "OFF", hours: 4.5, promised: "2026-09-05" },
  { id: "QJ5", orderId: "WO-8858", client: "Riverline Breweries", label: "Mugs, part 2 of 4", processGroup: "UV DTF", machineId: "UDT", hours: 7, promised: "2026-08-18" },
];

/* ------------------------------------------------------------------ */
/* Stores                                                              */
/* ------------------------------------------------------------------ */

export type StockItem = {
  id: string;
  name: string;
  store: string;
  unit: string;
  inHand: number;
  committed: number;
  reorder: number;
  leadDays: number;
  rate: number;
  supplier: string;
};

export const seedStock: StockItem[] = [
  { id: "ST1", name: "3M vinyl 1.37m — gloss", store: "Roll store", unit: "rolls", inHand: 14, committed: 19, reorder: 25, leadDays: 21, rate: 78, supplier: "Guangzhou" },
  { id: "ST2", name: "Flex banner 440gsm", store: "Roll store", unit: "rolls", inHand: 62, committed: 18, reorder: 30, leadDays: 21, rate: 46.5, supplier: "Guangzhou" },
  { id: "ST3", name: "ACP sheet 3mm", store: "Sheet store", unit: "sheets", inHand: 96, committed: 210, reorder: 120, leadDays: 28, rate: 31.2, supplier: "Guangzhou" },
  { id: "ST4", name: "Blank T-shirt 180gsm", store: "Garment store", unit: "pcs", inHand: 1240, committed: 600, reorder: 500, leadDays: 35, rate: 2.1, supplier: "Guangzhou" },
  { id: "ST5", name: "Ceramic mug 11oz", store: "Gift store", unit: "pcs", inHand: 3600, committed: 4000, reorder: 1000, leadDays: 42, rate: 1.05, supplier: "Guangzhou" },
  { id: "ST6", name: "DTF ink — white", store: "Ink store", unit: "L", inHand: 18, committed: 6.4, reorder: 10, leadDays: 30, rate: 71, supplier: "Guangzhou" },
  { id: "ST7", name: "DTF ink — CMYK set", store: "Ink store", unit: "L", inHand: 24, committed: 8.1, reorder: 12, leadDays: 30, rate: 62, supplier: "Guangzhou" },
  { id: "ST8", name: "Cast acrylic 5mm clear", store: "Sheet store", unit: "sheets", inHand: 42, committed: 12, reorder: 20, leadDays: 28, rate: 54, supplier: "Guangzhou" },
  { id: "ST9", name: "Lamination film — matt", store: "Roll store", unit: "rolls", inHand: 9, committed: 7, reorder: 12, leadDays: 21, rate: 62, supplier: "Guangzhou" },
  { id: "ST10", name: "Hi-vis vest", store: "Garment store", unit: "pcs", inHand: 420, committed: 300, reorder: 200, leadDays: 35, rate: 3.8, supplier: "Local — Port City" },
  { id: "ST11", name: "Hot-melt powder", store: "Ink store", unit: "kg", inHand: 46, committed: 11, reorder: 20, leadDays: 30, rate: 8.4, supplier: "Guangzhou" },
  { id: "ST12", name: "Ply 18mm", store: "Sheet store", unit: "sheets", inHand: 58, committed: 40, reorder: 25, leadDays: 14, rate: 39, supplier: "Local — Port City" },
];

export type Shipment = {
  id: string;
  supplier: string;
  contents: string;
  eta: string;
  status: "In transit" | "Awaiting confirmation" | "Arriving";
  value: number;
};

export const seedShipments: Shipment[] = [
  { id: "PO-2244", supplier: "Guangzhou", contents: "ACP sheets ×400, mugs ×5,000", eta: "2026-08-19", status: "In transit", value: 17700 },
  { id: "PO-2251", supplier: "Guangzhou", contents: "Vinyl ×40 rolls, lamination film ×20", eta: "2026-09-02", status: "Awaiting confirmation", value: 4360 },
  { id: "PO-2258", supplier: "Local — Port City", contents: "Blank T-shirts ×800, hi-vis ×300", eta: "2026-08-05", status: "Arriving", value: 2820 },
];

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export type Operator = {
  id: string;
  name: string;
  machineId: string;
  jobs: number;
  outputPerHour: string;
  yield: number;
  reworkCost: number;
  certified: string[];
  action: string;
};

export const seedOperators: Operator[] = [
  { id: "OP1", name: "Jay K.", machineId: "UV1", jobs: 41, outputPerHour: "1.9 m²", yield: 97, reworkCost: 60, certified: ["UV1", "UV2", "UV3"], action: "Can train others" },
  { id: "OP2", name: "Arun M.", machineId: "LF2", jobs: 38, outputPerHour: "2.4 m²", yield: 95, reworkCost: 142, certified: ["LF1", "LF2", "LAM"], action: "On track" },
  { id: "OP3", name: "Gita T.", machineId: "DTF", jobs: 33, outputPerHour: "62 pcs", yield: 86, reworkCost: 1830, certified: ["DTF"], action: "Underbase training" },
  { id: "OP4", name: "Dev N.", machineId: "ECO", jobs: 29, outputPerHour: "1.7 m²", yield: 90, reworkCost: 410, certified: ["ECO", "SOL"], action: "Cut calibration" },
  { id: "OP5", name: "Ben L.", machineId: "CNC", jobs: 9, outputPerHour: "0.8 pcs", yield: 88, reworkCost: 530, certified: ["CNC"], action: "Nesting workshop" },
  { id: "OP6", name: "Esha B.", machineId: "OFF", jobs: 22, outputPerHour: "410 sheets", yield: 94, reworkCost: 188, certified: ["OFF", "LAM"], action: "On track" },
  { id: "OP7", name: "Paul I.", machineId: "UDT", jobs: 26, outputPerHour: "88 pcs", yield: 93, reworkCost: 214, certified: ["UDT", "DTF"], action: "On track" },
  { id: "OP8", name: "Clara M.", machineId: "LAS", jobs: 12, outputPerHour: "1.1 pcs", yield: 91, reworkCost: 260, certified: ["LAS"], action: "Second operator needed" },
];

export const skillMatrix = [
  { group: "UV flatbed", certified: 4, needed: 5 },
  { group: "Large format", certified: 6, needed: 8 },
  { group: "DTF / UV DTF", certified: 2, needed: 4 },
  { group: "CNC router", certified: 1, needed: 3 },
  { group: "Laser cutter", certified: 1, needed: 3 },
  { group: "Offset", certified: 1, needed: 2 },
  { group: "Lamination", certified: 3, needed: 3 },
  { group: "Installation rigging", certified: 17, needed: 20 },
];

export const reworkCauses = [
  { cause: "Colour mismatch", pct: 34 },
  { cause: "DTF adhesion", pct: 26 },
  { cause: "Cut registration", pct: 18 },
  { cause: "Wrong artwork version", pct: 13 },
  { cause: "Handling damage", pct: 9 },
];

export const lostReasons = [
  { reason: "Price too high", pct: 44 },
  { reason: "Lead time too long", pct: 23 },
  { reason: "No response", pct: 18 },
  { reason: "Client postponed", pct: 10 },
  { reason: "Quality concern", pct: 5 },
];

export const delayCauses = [
  { cause: "Material not in stock", pct: 38 },
  { cause: "Machine breakdown", pct: 22 },
  { cause: "Artwork approval late", pct: 19 },
  { cause: "Rework", pct: 14 },
  { cause: "Site not ready", pct: 7 },
];

/* ------------------------------------------------------------------ */
/* Crews, automations, rollout                                         */
/* ------------------------------------------------------------------ */

export type Crew = {
  id: string;
  name: string;
  site: string;
  orderId: string;
  task: string;
  state: "On site" | "Waiting" | "Travelling" | "Signed off";
  people: number;
};

export const seedCrews: Crew[] = [
  { id: "CR-A", name: "Crew A", site: "Blvd du 30 Juin", orderId: "WO-8853", task: "Vodacom billboard, 12×4m — cherry picker booked to 13:00", state: "On site", people: 7 },
  { id: "CR-B", name: "Crew B", site: "Unity Bank Gombe", orderId: "WO-8841", task: "14 fascia boards — held at the payment gate", state: "Waiting", people: 6 },
  { id: "CR-C", name: "Crew C", site: "Metro Market, Bandal", orderId: "WO-8832", task: "Backlit letters, electrical connection needed", state: "Travelling", people: 7 },
];

export type Automation = {
  id: string;
  title: string;
  detail: string;
  phase: 1 | 2;
  on: boolean;
};

export const seedAutomations: Automation[] = [
  { id: "A1", title: "Inquiry reader", detail: "Pulls client, item, quantity and deadline out of email and WhatsApp and opens the inquiry. 78% need no typing.", phase: 1, on: true },
  { id: "A2", title: "Priority scoring", detail: "Ranks the queue on value, deadline, client tier and free capacity.", phase: 1, on: true },
  { id: "A3", title: "Quotation drafting", detail: "Builds the estimate from the rate card and past jobs. Your estimator approves or edits.", phase: 1, on: true },
  { id: "A4", title: "Idle-capacity filler", detail: "Watches for gaps over 45 minutes and proposes which queued job fits.", phase: 1, on: true },
  { id: "A5", title: "Artwork preflight", detail: "Resolution, bleed, colour and spelling checked the moment a file arrives.", phase: 1, on: true },
  { id: "A6", title: "Client desk on WhatsApp", detail: "Answers status, price and delivery questions in French or English. Hands over anything unusual.", phase: 1, on: true },
  { id: "A7", title: "Payment follow-up", detail: "Timed reminders before and after the due date, escalating to the unit head.", phase: 1, on: true },
  { id: "A8", title: "Reorder watch", detail: "Reorder points that account for import lead times and jobs already committed.", phase: 1, on: true },
  { id: "A9", title: "Daily brief", detail: "One WhatsApp message at 07:00: yesterday's numbers, today's risks, what needs a decision.", phase: 1, on: true },
  { id: "A10", title: "Meta and Google lead capture", detail: "Ads for corporate branding in Port City. Leads land straight in the inquiry desk, scored and routed.", phase: 2, on: false },
  { id: "A11", title: "Reorder campaigns", detail: "Clients who bought mugs in Q4 last year get an approach in Q3 this year, priced and ready.", phase: 2, on: false },
  { id: "A12", title: "Idle-capacity offers", detail: "When the CNC is free for a week, the system drafts an offer to the clients who buy acrylic work.", phase: 2, on: false },
  { id: "A13", title: "Referral tracking", detail: "Records who sends you work and what it is worth. Relationship business, measured.", phase: 2, on: false },
  { id: "A14", title: "Dynamic quantity offers", detail: "\"400 pieces instead of 300 costs 18% more and prints in the same setup.\" Sent with the quote.", phase: 2, on: false },
];

export const rolloutPhases = [
  {
    phase: "Phase 1",
    weeks: "Weeks 1–6",
    title: "Get the floor visible",
    items: [
      "Inquiry desk — email, WhatsApp, walk-in",
      "Rate card and costing engine, built with your unit head",
      "Quotations with approval and versioning",
      "Works orders and payment terms",
      "Machine master — all 11 groups",
      "Production planner and job cards",
    ],
    outcome: "Ends with a real quote priced by the system and a real job scheduled on it.",
  },
  {
    phase: "Phase 2",
    weeks: "Weeks 7–12",
    title: "Close the loop",
    items: [
      "Stores — GRN, issue, reorder, imports with landed cost",
      "Dispatch, delivery notes, proof of delivery",
      "Installation crew app",
      "Client portal and WhatsApp desk",
      "Quality gates and operator scorecards",
      "Job costing — quoted against actual",
    ],
    outcome: "Ends with a job tracked from goods receipt to the client's signature.",
  },
  {
    phase: "Phase 3",
    weeks: "Weeks 13–18",
    title: "Fill the machines",
    items: [
      "Meta and Google lead capture into the inquiry desk",
      "Idle-capacity offers and reorder campaigns",
      "Referral tracking",
      "Management dashboards and the daily brief",
      "Training paths and certification",
      "Accounts hand-off — or full Odoo integration",
    ],
    outcome: "Ends with demand generated by the system, not only by relationships.",
  },
];

export const rolloutInputs = [
  { need: "Item and material list with current rates", when: "Week 1" },
  { need: "Machine list with hourly rates and shift hours", when: "Week 1" },
  { need: "Group discount and MOQ rules per item", when: "Week 1" },
  { need: "Last 12 months of jobs, in any form", when: "Week 2" },
  { need: "Staff list with roles and machine skills", when: "Week 2" },
  { need: "One estimator and one supervisor, two hours a week", when: "Throughout" },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const money = (n: number, decimals = 0) =>
  "$" +
  n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const daysBetween = (a: Date, b: Date) =>
  Math.round((b.getTime() - a.getTime()) / 86_400_000);

export const parseDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const formatDate = (iso: string) =>
  parseDate(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });

/** Priority score used on the inquiry desk. Weights are the ones shown on screen. */
export function priorityScore(
  inq: Inquiry,
  utilisation: Record<string, number>,
  maxValue: number
) {
  const valueScore = Math.min(inq.value / maxValue, 1) * 30;
  const days = Math.max(daysBetween(TODAY, parseDate(inq.wantedBy)), 0);
  const deadlineScore = (1 - Math.min(days / 45, 1)) * 25;
  const tierScore = inq.source === "Group" ? 20 : inq.source === "Corporate" ? 14 : 10;
  const free = 1 - (utilisation[inq.machineId] ?? 0.6);
  const capacityScore = free * 15;
  const marginScore = 10 * 0.8;
  return Math.round(valueScore + deadlineScore + tierScore + capacityScore + marginScore);
}
