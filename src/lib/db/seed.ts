// Garage — demo seed data. Everything is local and simulated.

import type {
  Appointment,
  AppNotification,
  Customer,
  Invoice,
  MaintenanceReminder,
  Part,
  Plan,
  QuoteItem,
  Review,
  Service,
  Tenant,
  User,
  Vehicle,
  VehicleDocument,
  WorkOrder,
  WorkOrderStatus,
  Agent,
} from "@/types";
import {
  agentsRepo,
  appointmentsRepo,
  customersRepo,
  invoicesRepo,
  notificationsRepo,
  partsRepo,
  plansRepo,
  remindersRepo,
  reviewsRepo,
  servicesRepo,
  tenantsRepo,
  usersRepo,
  vehiclesRepo,
  workOrdersRepo,
} from "./repos";
import { clearAll, readRaw, uid, writeRaw } from "./storage";
import { quoteTotals } from "@/lib/orders";

const SEED_FLAG = "seeded";
// Bump when the seed shape changes to force a clean reseed of the demo.
const SEED_VERSION = "13";

// Tiny base64 placeholder images (kept small to respect the ~5MB quota).
const PHOTO_A =
  "data:image/svg+xml;base64," +
  btoaSafe(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='120'><rect width='100%' height='100%' fill='#e4e4e7'/><text x='50%' y='52%' font-family='sans-serif' font-size='14' fill='#71717a' text-anchor='middle'>Mottagning</text></svg>`,
  );
const PHOTO_B =
  "data:image/svg+xml;base64," +
  btoaSafe(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='120'><rect width='100%' height='100%' fill='#d4d4d8'/><text x='50%' y='52%' font-family='sans-serif' font-size='14' fill='#52525b' text-anchor='middle'>Detalj</text></svg>`,
  );
// Vehicle-level cover/gallery placeholders (replaced by real photos later).
const PHOTO_COVER =
  "data:image/svg+xml;base64," +
  btoaSafe(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'><rect width='100%' height='100%' fill='#cbd5e1'/><text x='50%' y='52%' font-family='sans-serif' font-size='18' fill='#475569' text-anchor='middle'>Omslag</text></svg>`,
  );
const PHOTO_GALLERY =
  "data:image/svg+xml;base64," +
  btoaSafe(
    `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><rect width='100%' height='100%' fill='#e2e8f0'/><text x='50%' y='52%' font-family='sans-serif' font-size='14' fill='#64748b' text-anchor='middle'>Foto</text></svg>`,
  );
// Tiny placeholder "signature" (a small scribble) kept as light base64.
const SIGNATURE =
  "data:image/svg+xml;base64," +
  btoaSafe(
    `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='60'><path d='M8 44 C28 8, 44 52, 62 28 S92 8, 110 40 S150 18, 172 34' fill='none' stroke='#101010' stroke-width='2'/></svg>`,
  );

function btoaSafe(s: string): string {
  if (typeof window !== "undefined" && window.btoa) return window.btoa(s);
  return "";
}

function code6(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function daysFromNow(days: number, hour = 10, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

function daysAgo(d: number): string {
  return new Date(Date.now() - d * 24 * 3600_000).toISOString();
}

// ---- Plans -----------------------------------------------------------------

export const PLANS: Plan[] = [
  {
    id: "plan_basico",
    name: "Bas",
    tier: "basico",
    priceMonthly: 299,
    limits: { maxOrders: 50, maxUsers: 3, maxPhotosPerOrder: 6 },
  },
  {
    id: "plan_pro",
    name: "Pro",
    tier: "pro",
    priceMonthly: 799,
    limits: { maxOrders: 300, maxUsers: 10, maxPhotosPerOrder: 15 },
  },
  {
    id: "plan_premium",
    name: "Premium",
    tier: "premium",
    priceMonthly: 1499,
    limits: { maxOrders: 2000, maxUsers: 50, maxPhotosPerOrder: 40 },
  },
];

// ---- Catalog (prices are scaled by the tenant currency factor) -------------

const SERVICE_NAMES: Array<[string, number, number]> = [
  ["Oljebyte med filter", 1290, 45],
  ["Bromskontroll", 990, 60],
  ["Kopplingsbyte", 8900, 240],
  ["Elektronisk felsökning", 890, 30],
  ["Hjulinställning och balansering", 1190, 50],
  ["Batteribyte", 590, 25],
  ["Kamremsbyte", 6900, 180],
];

// [name, price, sku, stockQty, minStock, location]. Some parts are seeded at or
// below their minimum so the "Bajo stock" badge and the alert show on the demo.
const PART_NAMES: Array<[string, number, string, number, number, string]> = [
  ["Oljefilter", 189, "FO-1024", 24, 8, "Hylla A-1"],
  ["Bromsbelägg fram", 720, "PF-2048", 3, 6, "Hylla B-2"],
  ["Syntetisk motorolja 5W30 (1 l)", 149, "AC-5W30", 40, 12, "Hylla A-3"],
  ["Batteri 70 Ah", 1450, "BAT-70", 2, 3, "Hylla C-1"],
  ["Däck 205/55 R16", 1190, "NE-2055", 10, 4, "Yttre lager"],
  ["Kopplingssats", 3400, "EMB-KIT", 1, 2, "Hylla C-4"],
];

// ---- Per-tenant seed shapes ------------------------------------------------

interface CustomerSeed {
  name: string;
  phone: string;
  email: string;
}

interface VehicleSeed {
  make: string;
  model: string;
  year: number;
  plate: string;
  km: number;
  color: string;
  customerIdx: number;
}

interface QuoteLineSeed {
  type: "labor" | "part";
  description: string;
  qty: number;
  unitPrice: number; // in SEK, before moms; scaled by the tenant factor
  rejected?: boolean; // becomes "rejected" once the customer decides
  warrantyMonths?: number;
  warrantyKm?: number;
}

interface OrderSeed {
  vehicleIdx: number;
  status: WorkOrderStatus;
  problem: string;
  lines?: QuoteLineSeed[];
  inspection?: Array<["ok" | "atencion" | "critico", string, string?]>;
  checkin?: { km: number; fuel: number; damage?: boolean };
  invoiceStatus?: Invoice["status"]; // delivered orders only
  review?: { rating: number; comment?: string };
  customerMessage?: string;
  // Optional richer chat thread (overrides the default messages). hAgo = hours
  // ago for createdAt; read=false on customer messages keeps them unread.
  thread?: Array<{
    from: "shop" | "customer";
    text: string;
    hAgo: number;
    read?: boolean;
  }>;
}

interface ReminderSeed {
  vehicleIdx: number;
  label: string;
  dueInDays?: number; // negative = overdue
  dueKmDelta?: number; // negative = already past (overdue)
  note?: string;
}

interface TenantSeed {
  tenant: Tenant;
  accent: string;
  ownerName: string;
  customers: CustomerSeed[];
  vehicles: VehicleSeed[];
  orders: OrderSeed[];
  reminders: ReminderSeed[];
  priceFactor: number; // 1 = prices as written, in SEK
}

// Shared inspection presets reused across orders.
const INSP_MIXED: Array<["ok" | "atencion" | "critico", string, string?]> = [
  ["ok", "Vätskenivåer"],
  ["atencion", "Bromsbelägg bak", "30 % kvar, håll under uppsikt"],
  ["critico", "Bromsbelägg fram", "Byte krävs omgående"],
  ["ok", "Däck"],
  ["atencion", "Batteri", "Låg laddning"],
];

const INSP_OK: Array<["ok" | "atencion" | "critico", string, string?]> = [
  ["ok", "Vätskenivåer"],
  ["ok", "Bromsar"],
  ["atencion", "Luftfilter", "Byte rekommenderas vid nästa service"],
  ["ok", "Belysning"],
];

// Showcase history applied to each tenant's vehicle 0: delivered orders spread
// across past years (each with its own invoice + check-in) so the public
// cartilla shows multi-year spend and a clearly rising odometer. kmRatio is the
// fraction of the vehicle's current km recorded at that point in time.
const SHOWCASE_ORDERS: Array<{
  yearsAgo: number;
  kmRatio: number;
  problem: string;
  lines: QuoteLineSeed[];
}> = [
  {
    yearsAgo: 4,
    kmRatio: 0.62,
    problem: "Service och oljebyte",
    lines: [
      { type: "labor", description: "Arbete — service", qty: 2, unitPrice: 1100 },
      { type: "part", description: "Syntetisk motorolja 5W30 (4 l)", qty: 4, unitPrice: 149 },
      { type: "part", description: "Oljefilter", qty: 1, unitPrice: 189 },
    ],
  },
  {
    yearsAgo: 3,
    kmRatio: 0.74,
    problem: "Kamrem och vattenpump",
    lines: [
      { type: "labor", description: "Arbete — kamrem", qty: 3, unitPrice: 1100 },
      {
        type: "part",
        description: "Kamremssats",
        qty: 1,
        unitPrice: 2600,
        warrantyMonths: 24,
        warrantyKm: 60000,
      },
    ],
  },
  {
    yearsAgo: 2,
    kmRatio: 0.86,
    problem: "Bromsar fram och bak",
    lines: [
      { type: "labor", description: "Arbete — bromsar", qty: 2, unitPrice: 1100 },
      { type: "part", description: "Bromsbelägg fram", qty: 1, unitPrice: 720, warrantyMonths: 12 },
      { type: "part", description: "Bromsskivor fram", qty: 2, unitPrice: 890 },
    ],
  },
];

// ---- Builders --------------------------------------------------------------

function quoteApproved(status: WorkOrderStatus): boolean {
  return (
    status === "aprobado" ||
    status === "en_reparacion" ||
    status === "listo" ||
    status === "entregado"
  );
}

function buildItems(
  lines: QuoteLineSeed[] | undefined,
  status: WorkOrderStatus,
  f: number,
): QuoteItem[] {
  if (!lines) return [];
  const decided = quoteApproved(status);
  return lines.map((l) => ({
    id: uid("qi"),
    type: l.type,
    description: l.description,
    qty: l.qty,
    unitPrice: Math.round(l.unitPrice * f),
    approval: l.rejected
      ? ("rejected" as const)
      : decided
        ? ("approved" as const)
        : ("pending" as const),
    ...(l.warrantyMonths ? { warrantyMonths: l.warrantyMonths } : {}),
    ...(l.warrantyKm ? { warrantyKm: l.warrantyKm } : {}),
  }));
}

/**
 * Example documents for the first vehicles of each tenant, with a mix of
 * vigente / por vencer (≤30 días) / vencido statuses so the cartilla and the
 * notification sweep have something meaningful to show.
 */
function buildVehicleDocs(tenantId: string, vehicleId: string, vi: number): VehicleDocument[] {
  const make = (
    type: VehicleDocument["type"],
    expiryIso: string,
    note?: string,
  ): VehicleDocument => ({
    id: uid("vdoc"),
    tenantId,
    vehicleId,
    type,
    expiryDate: expiryIso,
    note,
    notified: false,
    createdAt: daysAgo(40 + vi),
  });

  if (vi === 0) {
    return [make("itv", daysFromNow(-18), "Ska besiktigas."), make("seguro", daysFromNow(210))];
  }
  if (vi === 1) {
    return [
      make("itv", daysFromNow(14), "Tid bokad hos besiktningsföretaget."),
      make("impuesto", daysFromNow(160)),
    ];
  }
  if (vi === 2) {
    return [
      make("seguro", daysFromNow(22), "Försäkringen förnyas snart."),
      make("itv", daysFromNow(320)),
    ];
  }
  return [];
}

function seedTenant(ts: TenantSeed): void {
  const { tenant, f } = { tenant: ts.tenant, f: ts.priceFactor };
  tenantsRepo.create(tenant);
  const t = tenant.id;
  const locationId = tenant.locations[0].id;

  // Users — owner (full access), staff (reception), mechanic.
  usersRepo.create({
    tenantId: t,
    name: ts.ownerName,
    email: `owner@${tenant.slug}.app`,
    role: "owner",
    locationId,
    active: true,
  } as Omit<User, "id">);
  usersRepo.create({
    tenantId: t,
    name: "Mottagning",
    email: `reception@${tenant.slug}.app`,
    role: "staff",
    locationId,
    active: true,
  } as Omit<User, "id">);
  const mechanic = usersRepo.create({
    tenantId: t,
    name: "Verkstad",
    email: `verkstad@${tenant.slug}.app`,
    role: "mechanic",
    locationId,
    active: true,
  } as Omit<User, "id">);

  // Services & parts (scaled by currency factor).
  SERVICE_NAMES.forEach(([name, basePrice, estimatedMinutes]) =>
    servicesRepo.create(t, {
      tenantId: t,
      name,
      basePrice: Math.round(basePrice * f),
      estimatedMinutes,
    } as Omit<Service, "id">),
  );
  PART_NAMES.forEach(([name, price, sku, stockQty, minStock, location]) =>
    partsRepo.create(t, {
      tenantId: t,
      name,
      price: Math.round(price * f),
      sku,
      stockQty,
      minStock,
      location,
      lowStockNotified: false,
    } as Omit<Part, "id">),
  );

  // Customers
  const customers: Customer[] = ts.customers.map((c, i) =>
    customersRepo.create(t, {
      tenantId: t,
      name: c.name,
      phone: c.phone,
      email: c.email,
      createdAt: daysAgo(40 + i * 9),
    } as Omit<Customer, "id">),
  );

  // Vehicles
  const FUELS = ["gasolina", "diesel", "hibrido", "gasolina", "diesel", "glp"] as const;
  const TRANS = ["manual", "automatico", "manual", "automatico"] as const;
  const CCS = [1598, 1968, 1497, 1995, 999, 1796];
  const HPS = [115, 150, 130, 190, 95, 140];
  const vehicles: Vehicle[] = ts.vehicles.map((v, vi) => {
    const coverId = uid("vph");
    const galId = uid("vph");
    const created = vehiclesRepo.create(t, {
      tenantId: t,
      customerId: customers[v.customerIdx % customers.length].id,
      accessCode: code6(),
      plate: v.plate,
      make: v.make,
      model: v.model,
      year: v.year,
      km: v.km,
      color: v.color,
      fuelType: FUELS[vi % FUELS.length],
      transmission: TRANS[vi % TRANS.length],
      displacementCc: CCS[vi % CCS.length],
      powerHp: HPS[vi % HPS.length],
      coverPhotoId: coverId,
      photos: [
        { id: coverId, url: PHOTO_COVER, label: "detalle", createdAt: daysAgo(60 + vi) },
        { id: galId, url: PHOTO_GALLERY, label: "detalle", createdAt: daysAgo(50 + vi) },
      ],
    } as Omit<Vehicle, "id">);
    // Example documents on the first three vehicles: a mix of vigente /
    // por vencer (≤30 días) / vencido so the cartilla shows the value.
    const docs = buildVehicleDocs(t, created.id, vi);
    if (docs.length > 0) {
      return vehiclesRepo.update(t, created.id, { documents: docs }) ?? created;
    }
    return created;
  });

  // Work orders
  ts.orders.forEach((spec, i) => {
    const v = vehicles[spec.vehicleIdx % vehicles.length];
    const items = buildItems(spec.lines, spec.status, f);
    const decided = quoteApproved(spec.status);
    // Delivered orders are spread across past months/years so the km trend and
    // the per-year spend breakdown show history; active orders stay recent.
    const delivered = spec.status === "entregado";
    const ageDays = delivered ? 120 + i * 95 : 0;
    const baseIso = delivered ? daysAgo(ageDays) : hoursAgo(50 - i * 2);
    const checkInIso = delivered ? daysAgo(ageDays) : hoursAgo(47 - i);
    // Delivery/invoice happen a few days after intake for delivered orders.
    const deliveredIso = delivered ? daysAgo(Math.max(ageDays - 3, 0)) : hoursAgo(2 + i);

    const order = workOrdersRepo.create(t, {
      tenantId: t,
      locationId,
      customerId: v.customerId,
      vehicleId: v.id,
      mechanicId: mechanic.id,
      status: spec.status,
      problemDescription: spec.problem,
      internalNotes: "Kunden informerad per telefon.",
      accessCode: code6(),
      items,
      photos: [
        { id: uid("ph"), url: PHOTO_A, label: "recepcion", createdAt: hoursAgo(48 - i) },
        { id: uid("ph"), url: PHOTO_B, label: "detalle", createdAt: hoursAgo(40 - i) },
      ],
      checkIn: spec.checkin
        ? {
            km: spec.checkin.km,
            fuelLevel: spec.checkin.fuel,
            bodyDamage: spec.checkin.damage
              ? [{ x: 0.32, y: 0.45, note: "Repa på framdörren" }]
              : [],
            customerSignature: SIGNATURE,
            createdAt: checkInIso,
          }
        : undefined,
      inspection: spec.inspection
        ? {
            items: spec.inspection.map(([status, name, note]) => ({
              id: uid("ins"),
              name,
              status,
              note,
            })),
            createdAt: hoursAgo(44 - i),
          }
        : undefined,
      messages: spec.thread
        ? spec.thread.map((m) => ({
            id: uid("m"),
            from: m.from,
            text: m.text,
            createdAt: hoursAgo(m.hAgo),
            // Shop messages are always "read" by the customer side; customer
            // messages keep the seeded read flag (default unread).
            read: m.from === "shop" ? true : (m.read ?? false),
          }))
        : [
            {
              id: uid("m"),
              from: "shop" as const,
              text: "Vi har tagit emot ditt fordon och håller dig uppdaterad.",
              createdAt: hoursAgo(46 - i),
              read: true,
            },
            ...(spec.customerMessage
              ? [
                  {
                    id: uid("m"),
                    from: "customer" as const,
                    text: spec.customerMessage,
                    createdAt: hoursAgo(20),
                    read: false,
                  },
                ]
              : []),
          ],
      quoteApproval: decided ? { signature: SIGNATURE, decidedAt: hoursAgo(30 - i) } : undefined,
      estimatedReadyAt: daysFromNow((i % 3) + 1, 18),
      createdAt: baseIso,
      updatedAt: deliveredIso,
    } as Omit<WorkOrder, "id">);

    // Invoice for delivered orders (mix of paid/pending).
    if (spec.status === "entregado" && spec.invoiceStatus) {
      const approved = order.items.filter((it) => it.approval === "approved");
      if (approved.length) {
        const { subtotal, tax, total } = quoteTotals(approved, tenant.taxRate);
        invoicesRepo.create(t, {
          tenantId: t,
          workOrderId: order.id,
          number: nextNumber(t),
          items: approved.map((it) => ({ ...it })),
          subtotal,
          tax,
          total,
          status: spec.invoiceStatus,
          createdAt: deliveredIso,
        } as Omit<Invoice, "id">);
      }
    }

    // Review for delivered orders that left feedback.
    if (spec.status === "entregado" && spec.review) {
      reviewsRepo.create(t, {
        tenantId: t,
        orderId: order.id,
        customerId: order.customerId,
        vehicleId: order.vehicleId,
        rating: spec.review.rating,
        comment: spec.review.comment,
        createdAt: hoursAgo(12 - i),
      } as Omit<Review, "id">);
    }
  });

  // Showcase vehicle (vehicle 0): multi-year delivered history so its public
  // cartilla shows spend across several years and a clearly rising odometer.
  const showcase = vehicles[0];
  if (showcase) {
    SHOWCASE_ORDERS.forEach((s, si) => {
      const items = buildItems(s.lines, "entregado", f);
      const createdIso = daysAgo(s.yearsAgo * 365 + 20 - si * 3);
      const deliveredIso = daysAgo(s.yearsAgo * 365 + 16 - si * 3);
      const km = Math.max(1000, Math.round(showcase.km * s.kmRatio));
      const order = workOrdersRepo.create(t, {
        tenantId: t,
        locationId,
        customerId: showcase.customerId,
        vehicleId: showcase.id,
        mechanicId: mechanic.id,
        status: "entregado",
        problemDescription: s.problem,
        internalNotes: "",
        accessCode: code6(),
        items,
        photos: [],
        checkIn: {
          km,
          fuelLevel: 50,
          bodyDamage: [],
          customerSignature: SIGNATURE,
          createdAt: createdIso,
        },
        messages: [],
        quoteApproval: { signature: SIGNATURE, decidedAt: createdIso },
        createdAt: createdIso,
        updatedAt: deliveredIso,
      } as Omit<WorkOrder, "id">);

      const { subtotal, tax, total } = quoteTotals(order.items, tenant.taxRate);
      invoicesRepo.create(t, {
        tenantId: t,
        workOrderId: order.id,
        number: nextNumber(t),
        items: order.items.map((it) => ({ ...it })),
        subtotal,
        tax,
        total,
        status: "paid",
        createdAt: deliveredIso,
      } as Omit<Invoice, "id">);
    });
  }

  // Appointments — today and upcoming, including online bookings.
  const appts: Array<[number, number, Appointment["status"], "online" | "manual"]> = [
    [0, 9, "confirmada", "online"],
    [0, 12, "programada", "manual"],
    [0, 16, "en_taller", "online"],
    [1, 10, "programada", "online"],
    [2, 11, "confirmada", "manual"],
  ];
  appts.forEach(([d, h, status, source], i) => {
    const v = vehicles[i % vehicles.length];
    appointmentsRepo.create(t, {
      tenantId: t,
      locationId,
      customerId: v.customerId,
      vehicleId: v.id,
      serviceIds: [],
      scheduledAt: daysFromNow(d, h),
      status,
      source,
    } as Omit<Appointment, "id">);
  });

  // Reminders — a mix of overdue and upcoming (drive dashboard + bell activity).
  ts.reminders.forEach((r) => {
    const v = vehicles[r.vehicleIdx % vehicles.length];
    remindersRepo.create(t, {
      tenantId: t,
      vehicleId: v.id,
      customerId: v.customerId,
      label: r.label,
      dueDate: r.dueInDays != null ? daysFromNow(r.dueInDays, 9) : undefined,
      dueKm: r.dueKmDelta != null ? v.km + r.dueKmDelta : undefined,
      note: r.note,
      status: "pending",
      notified: false,
      createdAt: daysAgo(15),
    } as Omit<MaintenanceReminder, "id">);
  });

  // Notifications — several unread so the bell shows activity.
  const notifs: Array<[AppNotification["type"], string, string, boolean]> = [
    ["cita", "Ny onlinebokning", "En tid har bokats till i dag.", false],
    ["presupuesto", "Offert väntar på svar", "En kund har inte svarat på offerten.", false],
    ["resena", "Nytt omdöme", "Du har fått ett nytt omdöme.", false],
    ["estado", "Fordon klart", "Ett fordon är klart för utlämning.", true],
  ];
  notifs.forEach(([type, title, body, read], i) =>
    notificationsRepo.create(t, {
      tenantId: t,
      type,
      title,
      body,
      read,
      createdAt: hoursAgo(i * 5 + 1),
    } as Omit<AppNotification, "id">),
  );

  // Agent — a simulated "AI-reception" that attends the inbox with manual
  // intents, smart data-access intents and a context document.
  agentsRepo.create(t, {
    tenantId: t,
    name: "AI-reception",
    purpose: "Mottagning och första kontakt med kunden",
    tone: "cercano",
    instructions:
      "Sköt WhatsApp-inkorgen. Svara på vanliga frågor om status, öppettider, priser och bokningar utifrån verkstadens uppgifter. Om du inte vet svaret, lämna över till en medarbetare.",
    status: "active",
    replies: [
      {
        id: uid("rule"),
        trigger: "öppettider, öppet, öppnar, stänger",
        response:
          "Vi har öppet måndag till fredag samt lördag förmiddag. Vad kan jag hjälpa dig med?",
      },
      {
        id: uid("rule"),
        trigger: "garanti, reklamation, ångerrätt",
        response:
          "Våra reparationer omfattas av garanti. Berätta vilken reservdel eller tjänst det gäller så får du mer information.",
      },
    ],
    handoffMessage: "Tack för ditt meddelande. En kollega på verkstaden hjälper dig strax.",
    timezone: "Europe/Stockholm",
    available247: false,
    responseHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      enabled: day < 5,
      from: day === 5 ? "10:00" : "09:00",
      to: day === 5 ? "14:00" : "18:00",
    })),
    offHoursMessage:
      "Vi har stängt just nu. Vi svarar så snart vi öppnar. Tack för att du hör av dig!",
    dataAccess: {
      vehiculos: true,
      presupuestos: true,
      servicios: true,
      agenda: true,
      ordenes: true,
      facturas: false,
    },
    contextDocs: [
      {
        id: uid("doc"),
        name: "vanliga-fragor-garanti.md",
        type: "text/markdown",
        text: [
          "# Vanliga frågor",
          "",
          "## Garanti",
          "Alla våra reparationer har 12 månaders garanti eller 20 000 km.",
          "Monterade reservdelar omfattas av tillverkarens garanti.",
          "",
          "## Betalning",
          "Vi tar emot kort, Swish och banköverföring. Du betalar när du hämtar fordonet.",
          "",
          "## Lånebil",
          "Vi erbjuder lånebil vid längre reparationer, i mån av tillgång.",
        ].join("\n"),
        createdAt: daysAgo(20),
      },
    ],
    createdAt: daysAgo(20),
  } as Omit<Agent, "id">);
}

// Per-tenant sequential invoice number, scoped to the current year.
function nextNumber(tenantId: string): string {
  const year = new Date().getFullYear();
  const prefix = `F-${year}-`;
  const existing = invoicesRepo.list(tenantId).filter((i) => i.number.startsWith(prefix));
  let max = 0;
  for (const inv of existing) {
    const n = parseInt(inv.number.slice(prefix.length), 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

// ---- Tenant datasets -------------------------------------------------------

const BRAKE_WARRANTY = { warrantyMonths: 12, warrantyKm: 20000 };

// Bergströms Bilverkstad — Stockholm (SEK, moms 25 %), Pro.
const BERGSTROM: TenantSeed = {
  priceFactor: 1,
  accent: "#2F6FED",
  ownerName: "Johan Bergström",
  tenant: {
    id: "tnt_bergstrom",
    name: "Bergströms Bilverkstad",
    slug: "bergstrom",
    accentColor: "#2F6FED",
    planId: "plan_pro",
    status: "active",
    currency: "SEK",
    taxRate: 0.25,
    legalName: "Bergströms Bilverkstad AB",
    taxId: "559000-0001",
    email: "info@bergstroms.example",
    phone: "08-465 004 10",
    googleReviewUrl: "https://g.page/r/bergstroms-bilverkstad/review",
    businessHours: weekHours("08:30", "19:00", "09:00", "14:00"),
    enabledModules: {
      stock: true,
      mensajes: true,
      recordatorios: true,
      resenas: true,
      reserva_online: true,
    },
    locations: [
      {
        id: "loc_bergstrom_1",
        tenantId: "tnt_bergstrom",
        name: "Stockholm",
        address: "Verkstadsgatan 12, 117 36 Stockholm",
        phone: "08-465 004 10",
      },
    ],
    createdAt: daysAgo(420),
  },
  customers: [
    { name: "Anna Lindqvist", phone: "070-174 06 11", email: "anna.lindqvist@example.com" },
    { name: "Erik Sandberg", phone: "070-174 06 12", email: "erik.sandberg@example.com" },
    { name: "Karin Nyström", phone: "070-174 06 13", email: "karin.nystrom@example.com" },
    { name: "Oskar Hedlund", phone: "070-174 06 14", email: "oskar.hedlund@example.com" },
    { name: "Maria Ekström", phone: "070-174 06 15", email: "maria.ekstrom@example.com" },
  ],
  vehicles: [
    {
      make: "Volvo",
      model: "V60",
      year: 2019,
      plate: "KLM 123",
      km: 78400,
      color: "Grå",
      customerIdx: 0,
    },
    {
      make: "Volkswagen",
      model: "Golf",
      year: 2017,
      plate: "BNP 567",
      km: 112300,
      color: "Vit",
      customerIdx: 1,
    },
    {
      make: "Renault",
      model: "Mégane",
      year: 2020,
      plate: "RST 901",
      km: 54100,
      color: "Blå",
      customerIdx: 2,
    },
    {
      make: "Volvo",
      model: "308",
      year: 2018,
      plate: "DGH 345",
      km: 89600,
      color: "Svart",
      customerIdx: 3,
    },
    {
      make: "Toyota",
      model: "Corolla",
      year: 2021,
      plate: "JKL 789",
      km: 32000,
      color: "Grå",
      customerIdx: 4,
    },
    {
      make: "Audi",
      model: "A3",
      year: 2019,
      plate: "MNB 234",
      km: 67200,
      color: "Svart",
      customerIdx: 0,
    },
  ],
  orders: [
    {
      vehicleIdx: 0,
      status: "recibido",
      problem: "Missljud vid inbromsning och vibrationer i ratten",
      checkin: { km: 78400, fuel: 60, damage: true },
    },
    {
      vehicleIdx: 1,
      status: "diagnostico",
      problem: "Motorlampan lyser",
      checkin: { km: 112300, fuel: 35 },
      inspection: INSP_OK,
    },
    {
      vehicleIdx: 2,
      status: "presupuesto_enviado",
      problem: "Komplett bromskontroll",
      checkin: { km: 54100, fuel: 80 },
      inspection: INSP_MIXED,
      thread: [
        {
          from: "shop",
          text: "Vi har tagit emot ditt fordon och håller dig uppdaterad.",
          hAgo: 46,
        },
        {
          from: "shop",
          text: "Felsökningen är klar: bromsbelägg och bromsskivor fram behöver bytas. Vi skickar offerten.",
          hAgo: 30,
        },
        { from: "customer", text: "Tack. Ingår momsen i priset?", hAgo: 26 },
        { from: "shop", text: "Ja, totalbeloppet i offerten är inklusive moms.", hAgo: 25 },
        {
          from: "customer",
          text: "Perfekt. När skulle den vara klar om jag godkänner i dag?",
          hAgo: 3,
          read: false,
        },
        {
          from: "customer",
          text: "En sak till, gäller garantin även skivorna?",
          hAgo: 2,
          read: false,
        },
      ],
      lines: [
        { type: "labor", description: "Arbete — bromsar", qty: 2, unitPrice: 1100 },
        {
          type: "part",
          description: "Bromsbelägg fram",
          qty: 1,
          unitPrice: 720,
          ...BRAKE_WARRANTY,
        },
        {
          type: "part",
          description: "Bromsskivor fram",
          qty: 2,
          unitPrice: 890,
          ...BRAKE_WARRANTY,
        },
      ],
    },
    {
      vehicleIdx: 3,
      status: "aprobado",
      problem: "Kopplingen slirar, byte av koppling",
      checkin: { km: 89600, fuel: 50 },
      inspection: INSP_MIXED,
      lines: [
        { type: "labor", description: "Arbete — koppling", qty: 4, unitPrice: 1100 },
        { type: "part", description: "Kopplingssats", qty: 1, unitPrice: 3400, warrantyMonths: 24 },
      ],
    },
    {
      vehicleIdx: 4,
      status: "en_reparacion",
      problem: "Kamremsbyte vid 90 000 km",
      checkin: { km: 32000, fuel: 70 },
      thread: [
        {
          from: "shop",
          text: "Vi har tagit emot ditt fordon och håller dig uppdaterad.",
          hAgo: 48,
        },
        { from: "customer", text: "God morgon, har ni hunnit börja med kamremmen?", hAgo: 28 },
        {
          from: "shop",
          text: "Ja, vi håller på. Vi passar på att kontrollera vattenpumpen också.",
          hAgo: 27,
        },
        { from: "customer", text: "Toppen, tack för att ni säger till.", hAgo: 26 },
        { from: "customer", text: "Tror ni att den är klar till fredag?", hAgo: 1, read: false },
      ],
      lines: [
        { type: "labor", description: "Arbete — kamrem", qty: 3, unitPrice: 1100 },
        {
          type: "part",
          description: "Kamremssats",
          qty: 1,
          unitPrice: 2600,
          warrantyMonths: 24,
          warrantyKm: 60000,
        },
      ],
    },
    {
      vehicleIdx: 5,
      status: "listo",
      problem: "Byte av olja och filter",
      checkin: { km: 67200, fuel: 45 },
      thread: [
        {
          from: "shop",
          text: "Vi har tagit emot ditt fordon och håller dig uppdaterad.",
          hAgo: 20,
        },
        { from: "shop", text: "Din bil är klar att hämta. Välkommen!", hAgo: 2 },
        { from: "customer", text: "Perfekt, jag hämtar den i eftermiddag. Tack!", hAgo: 1 },
      ],
      lines: [
        { type: "labor", description: "Arbete — underhåll", qty: 1, unitPrice: 1100 },
        { type: "part", description: "Syntetisk motorolja 5W30 (4 l)", qty: 4, unitPrice: 149 },
        { type: "part", description: "Oljefilter", qty: 1, unitPrice: 189 },
      ],
    },
    {
      vehicleIdx: 0,
      status: "entregado",
      problem: "Byte av bromsbelägg och skivor",
      checkin: { km: 76000, fuel: 55 },
      inspection: INSP_OK,
      invoiceStatus: "paid",
      review: { rating: 5, comment: "Snabba och väldigt ärliga. Jag kommer gärna tillbaka." },
      lines: [
        {
          type: "labor",
          description: "Arbete — bromsar",
          qty: 2,
          unitPrice: 1100,
          ...BRAKE_WARRANTY,
        },
        {
          type: "part",
          description: "Bromsbelägg fram",
          qty: 1,
          unitPrice: 720,
          ...BRAKE_WARRANTY,
        },
      ],
    },
    {
      vehicleIdx: 2,
      status: "entregado",
      problem: "Batteribyte",
      invoiceStatus: "pending",
      review: { rating: 4 },
      lines: [
        { type: "labor", description: "Arbete", qty: 1, unitPrice: 900 },
        { type: "part", description: "Batteri 70 Ah", qty: 1, unitPrice: 1450, warrantyMonths: 24 },
      ],
    },
  ],
  reminders: [
    { vehicleIdx: 0, label: "Oljebyte", dueInDays: -8, note: "Var 15 000:e km" },
    { vehicleIdx: 1, label: "Service vid 120 000 km", dueKmDelta: -3000 },
    { vehicleIdx: 4, label: "Nästa besiktning", dueInDays: 25 },
    { vehicleIdx: 2, label: "Däckskifte", dueInDays: 40 },
  ],
};

// Norrbil — Umeå (SEK, moms 25 %), Bas.
const NORRBIL: TenantSeed = {
  priceFactor: 1,
  accent: "#0F766E",
  ownerName: "Lars Norberg",
  tenant: {
    id: "tnt_norrbil",
    name: "Norrbil",
    slug: "norrbil",
    accentColor: "#0F766E",
    planId: "plan_basico",
    status: "active",
    currency: "SEK",
    taxRate: 0.25,
    legalName: "Norrbil Service AB",
    taxId: "559000-0002",
    email: "info@norrbil.example",
    phone: "070-174 06 50",
    googleReviewUrl: "https://g.page/r/norrbil-umea/review",
    businessHours: weekHours("09:00", "18:30", "10:00", "13:30"),
    enabledModules: {
      stock: true,
      mensajes: false,
      recordatorios: true,
      resenas: true,
      reserva_online: true,
    },
    locations: [
      {
        id: "loc_norrbil_1",
        tenantId: "tnt_norrbil",
        name: "Umeå",
        address: "Industrivägen 45, 901 30 Umeå",
        phone: "070-174 06 50",
      },
    ],
    createdAt: daysAgo(640),
  },
  customers: [
    { name: "Mikael Holm", phone: "070-174 06 16", email: "mikael.holm@example.com" },
    { name: "Sara Wikström", phone: "070-174 06 17", email: "sara.wikstrom@example.com" },
    { name: "Elin Forsberg", phone: "070-174 06 18", email: "elin.forsberg@example.com" },
    { name: "Jonas Åström", phone: "070-174 06 19", email: "jonas.astrom@example.com" },
  ],
  vehicles: [
    {
      make: "Citroën",
      model: "C4",
      year: 2018,
      plate: "HBV 452",
      km: 95200,
      color: "Grå",
      customerIdx: 0,
    },
    {
      make: "Ford",
      model: "Focus",
      year: 2016,
      plate: "GLC 883",
      km: 134800,
      color: "Blå",
      customerIdx: 1,
    },
    {
      make: "Dacia",
      model: "Sandero",
      year: 2020,
      plate: "JTR 129",
      km: 41300,
      color: "Vit",
      customerIdx: 2,
    },
    {
      make: "Opel",
      model: "Corsa",
      year: 2019,
      plate: "KDP 667",
      km: 58900,
      color: "Röd",
      customerIdx: 3,
    },
  ],
  orders: [
    {
      vehicleIdx: 0,
      status: "recibido",
      problem: "Allmän service och kontroll",
      checkin: { km: 95200, fuel: 40 },
    },
    {
      vehicleIdx: 1,
      status: "presupuesto_enviado",
      problem: "Missljud från framfjädringen",
      checkin: { km: 134800, fuel: 25, damage: true },
      inspection: INSP_MIXED,
      lines: [
        { type: "labor", description: "Arbete — fjädring", qty: 2, unitPrice: 1000 },
        {
          type: "part",
          description: "Stötdämpare fram (par)",
          qty: 1,
          unitPrice: 2400,
          warrantyMonths: 12,
        },
      ],
    },
    {
      vehicleIdx: 2,
      status: "en_reparacion",
      problem: "Byte av olja och filter",
      checkin: { km: 41300, fuel: 65 },
      lines: [
        { type: "labor", description: "Arbete", qty: 1, unitPrice: 1000 },
        { type: "part", description: "Syntetisk motorolja 5W30 (4 l)", qty: 4, unitPrice: 149 },
        { type: "part", description: "Oljefilter", qty: 1, unitPrice: 189 },
      ],
    },
    {
      vehicleIdx: 3,
      status: "entregado",
      problem: "Kontroll av bromsar och bromsbelägg",
      checkin: { km: 58000, fuel: 50 },
      inspection: INSP_OK,
      invoiceStatus: "paid",
      review: { rating: 5, comment: "Trevligt bemötande och rimligt pris." },
      lines: [
        {
          type: "labor",
          description: "Arbete — bromsar",
          qty: 2,
          unitPrice: 1000,
          ...BRAKE_WARRANTY,
        },
        {
          type: "part",
          description: "Bromsbelägg fram",
          qty: 1,
          unitPrice: 720,
          ...BRAKE_WARRANTY,
        },
      ],
    },
    {
      vehicleIdx: 0,
      status: "entregado",
      problem: "Batteribyte",
      invoiceStatus: "pending",
      review: { rating: 3, comment: "Bra, även om det tog längre tid än utlovat." },
      lines: [
        { type: "labor", description: "Arbete", qty: 1, unitPrice: 800 },
        { type: "part", description: "Batteri 70 Ah", qty: 1, unitPrice: 1450, warrantyMonths: 24 },
      ],
    },
  ],
  reminders: [
    { vehicleIdx: 1, label: "Service vid 135 000 km", dueKmDelta: -200 },
    { vehicleIdx: 0, label: "Oljebyte", dueInDays: -3 },
    { vehicleIdx: 2, label: "Nästa besiktning", dueInDays: 30 },
  ],
};

// Öresunds Bilservice — Malmö (SEK, moms 25 %), Premium.
const ORESUND: TenantSeed = {
  priceFactor: 1,
  accent: "#B45309",
  ownerName: "Henrik Lund",
  tenant: {
    id: "tnt_oresund",
    name: "Bergströms Bilverkstad",
    slug: "oresund",
    accentColor: "#B45309",
    planId: "plan_premium",
    status: "active",
    currency: "SEK",
    taxRate: 0.25,
    legalName: "Öresunds Bilservice AB",
    taxId: "559000-0003",
    email: "info@oresund.example",
    phone: "040-628 04 10",
    googleReviewUrl: "https://g.page/r/oresunds-bilservice/review",
    businessHours: weekHours("08:00", "19:00", "09:00", "15:00"),
    locations: [
      {
        id: "loc_oresund_1",
        tenantId: "tnt_oresund",
        name: "Stockholm",
        address: "Hamngatan 34, 211 22 Malmö",
        phone: "040-628 04 10",
      },
    ],
    createdAt: daysAgo(300),
    enabledModules: {
      stock: true,
      mensajes: true,
      recordatorios: true,
      resenas: true,
      reserva_online: true,
    },
  },
  customers: [
    { name: "Fredrik Persson", phone: "070-174 06 20", email: "fredrik.persson@example.com" },
    { name: "Emma Nilsson", phone: "070-174 06 21", email: "emma.nilsson@example.com" },
    { name: "Ali Rahimi", phone: "070-174 06 22", email: "ali.rahimi@example.com" },
    { name: "Lena Olsson", phone: "070-174 06 23", email: "lena.olsson@example.com" },
  ],
  vehicles: [
    {
      make: "Nissan",
      model: "Qashqai",
      year: 2020,
      plate: "NXP 123",
      km: 62500,
      color: "Grå",
      customerIdx: 0,
    },
    {
      make: "Skoda",
      model: "Octavia",
      year: 2019,
      plate: "MWR 789",
      km: 88200,
      color: "Vit",
      customerIdx: 1,
    },
    {
      make: "Volkswagen",
      model: "Passat",
      year: 2021,
      plate: "PKL 45A",
      km: 35400,
      color: "Svart",
      customerIdx: 2,
    },
    {
      make: "Toyota",
      model: "Hilux",
      year: 2018,
      plate: "NCT 234",
      km: 110600,
      color: "Silver",
      customerIdx: 3,
    },
    {
      make: "Kia",
      model: "Ceed",
      year: 2022,
      plate: "RST 890",
      km: 21800,
      color: "Röd",
      customerIdx: 0,
    },
  ],
  orders: [
    {
      vehicleIdx: 0,
      status: "recibido",
      problem: "Stor service vid 60 000 km",
      checkin: { km: 62500, fuel: 50 },
    },
    {
      vehicleIdx: 1,
      status: "presupuesto_enviado",
      problem: "Bromsarna gnisslar",
      customerMessage: "Är det garanti på bromsbeläggen?",
      checkin: { km: 88200, fuel: 30 },
      inspection: INSP_MIXED,
      lines: [
        { type: "labor", description: "Arbete — bromsar", qty: 2, unitPrice: 1100 },
        {
          type: "part",
          description: "Bromsbelägg fram",
          qty: 1,
          unitPrice: 720,
          ...BRAKE_WARRANTY,
        },
      ],
    },
    {
      vehicleIdx: 2,
      status: "aprobado",
      problem: "Kopplingsbyte på grund av slitage",
      checkin: { km: 35400, fuel: 70, damage: true },
      inspection: INSP_OK,
      lines: [
        { type: "labor", description: "Arbete — koppling", qty: 4, unitPrice: 1100 },
        { type: "part", description: "Kopplingssats", qty: 1, unitPrice: 3400, warrantyMonths: 24 },
      ],
    },
    {
      vehicleIdx: 3,
      status: "en_reparacion",
      problem: "Stor service och oljebyte",
      checkin: { km: 110600, fuel: 45 },
      lines: [
        { type: "labor", description: "Arbete — stor service", qty: 2, unitPrice: 1100 },
        { type: "part", description: "Syntetisk motorolja 5W30 (5 l)", qty: 5, unitPrice: 149 },
        { type: "part", description: "Tändstift (4-pack)", qty: 1, unitPrice: 520 },
      ],
    },
    {
      vehicleIdx: 4,
      status: "entregado",
      problem: "Byte av bromsbelägg fram",
      checkin: { km: 21000, fuel: 60 },
      inspection: INSP_OK,
      invoiceStatus: "paid",
      review: { rating: 5, comment: "Utmärkt service, mycket professionellt." },
      lines: [
        {
          type: "labor",
          description: "Arbete — bromsar",
          qty: 2,
          unitPrice: 1100,
          ...BRAKE_WARRANTY,
        },
        {
          type: "part",
          description: "Bromsbelägg fram",
          qty: 1,
          unitPrice: 720,
          ...BRAKE_WARRANTY,
        },
      ],
    },
    {
      vehicleIdx: 0,
      status: "entregado",
      problem: "Liten service",
      invoiceStatus: "pending",
      review: { rating: 4, comment: "Allt gick bra." },
      lines: [
        { type: "labor", description: "Arbete", qty: 1, unitPrice: 1100 },
        { type: "part", description: "Oljefilter", qty: 1, unitPrice: 189 },
      ],
    },
  ],
  reminders: [
    { vehicleIdx: 3, label: "Stor service", dueInDays: -10, note: "Var 20 000:e km" },
    { vehicleIdx: 0, label: "Service vid 65 000 km", dueKmDelta: -1500 },
    { vehicleIdx: 2, label: "Besiktning", dueInDays: 20 },
  ],
};

// Build a 7-day business-hours array (Mon–Sun). Saturday uses the short range,
// Sunday is closed.
function weekHours(open: string, close: string, satOpen: string, satClose: string) {
  return [
    { open: true, from: open, to: close }, // Mon
    { open: true, from: open, to: close }, // Tue
    { open: true, from: open, to: close }, // Wed
    { open: true, from: open, to: close }, // Thu
    { open: true, from: open, to: close }, // Fri
    { open: true, from: satOpen, to: satClose }, // Sat
    { open: false, from: "00:00", to: "00:00" }, // Sun
  ];
}

// ---- Entry points ----------------------------------------------------------

export function seedIfEmpty(): void {
  if (typeof window === "undefined") return;
  // Version-aware: when the seed shape changes we wipe & reseed so the demo
  // always reflects the latest data.
  if (readRaw(SEED_FLAG) === SEED_VERSION) return;
  clearAll();
  doSeed();
}

function doSeed(): void {
  PLANS.forEach((p) => plansRepo.create(p));

  // System superadmin (global users collection).
  usersRepo.create({
    tenantId: null,
    name: "Superadmin",
    email: "admin@talleo.app",
    role: "superadmin",
  } as Omit<User, "id">);

  seedTenant(BERGSTROM);
  seedTenant(NORRBIL);
  seedTenant(ORESUND);

  writeRaw(SEED_FLAG, SEED_VERSION);
}

export function resetDemo(): void {
  clearAll();
  doSeed();
}
