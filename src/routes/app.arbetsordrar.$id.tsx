// Garage — ficha de orden (hub central). Cabecera, control de pipeline, notas,
// mensajes al cliente, fotos y resumen de presupuesto (solo lectura), compartir.
// Inspección y Check-in quedan como placeholders para el siguiente prompt.

import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Car,
  User,
  Wrench,
  Send,
  Camera,
  Copy,
  Share2,
  Loader2,
  Trash2,
  Receipt,
  BellRing,
} from "lucide-react";
import { PageHeader } from "@/components/base/PageHeader";
import { EmptyState } from "@/components/base/EmptyState";
import { DataCard } from "@/components/base/DataCard";
import { StatusBadge } from "@/components/base/StatusBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth/AuthContext";
import { customersRepo, vehiclesRepo, workOrdersRepo } from "@/lib/db";
import {
  PHOTO_LABELS,
  PHOTO_LABEL_TEXT,
  STATUS_LABELS,
  addOrderPhoto,
  addShopMessage,
  changeOrderStatus,
  listMechanics,
  nextStatuses,
  removeOrderPhoto,
  updateOrder,
} from "@/lib/orders";
import { QuoteEditor } from "@/components/app/QuoteEditor";
import { InspectionEditor } from "@/components/app/InspectionEditor";
import { CheckInEditor } from "@/components/app/CheckInEditor";
import { ReminderFormDialog } from "@/components/app/ReminderFormDialog";
import { OrderTechInfoCard } from "@/components/app/OrderTechInfoCard";
import { generateInvoiceFromOrder, getInvoiceByWorkOrderId } from "@/lib/invoices";
import { compressImage } from "@/lib/image";
import { formatDateTime } from "@/lib/format";
import { can, canEdit, isModuleEnabled } from "@/lib/permissions";
import type { Photo, Tenant, WorkOrder } from "@/types";
import { toast } from "sonner";

export const Route = createFileRoute("/app/arbetsordrar/$id")({
  component: OrderDetail,
});

const MAX_PHOTOS = 12;

function OrderDetail() {
  const { id } = Route.useParams();
  const { ready, user, tenant } = useAuth();
  const [version, setVersion] = useState(0);
  const [reminderOpen, setReminderOpen] = useState(false);
  const bump = () => setVersion((v) => v + 1);

  const order = useMemo(() => {
    if (!ready || !tenant) return null;
    return workOrdersRepo.getById(tenant.id, id) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tenant, id, version]);

  if (!tenant || !user) return null;
  if (!order) {
    return (
      <div>
        <BackLink />
        <EmptyState title="Arbetsordern hittades inte" description="Kunden kan ha tagits bort." />
      </div>
    );
  }

  const vehicle = vehiclesRepo.getById(tenant.id, order.vehicleId);
  const customer = customersRepo.getById(tenant.id, order.customerId);
  const mechanics = listMechanics(tenant.id);
  const transitions = nextStatuses(order.status);
  const canQuote = can(user.role, "presupuestos");
  const canBill = can(user.role, "facturacion");
  const canScheduleReminder =
    order.status === "entregado" && !!vehicle && canEdit(user.role, "recordatorios");

  const move = (next: string) => {
    changeOrderStatus(tenant, order, next as WorkOrder["status"]);
    toast.success(`Status: ${STATUS_LABELS[next as WorkOrder["status"]]}`);
    bump();
  };

  const setMechanic = (mid: string) => {
    updateOrder(tenant.id, order.id, { mechanicId: mid });
    bump();
  };

  return (
    <div>
      <BackLink />
      <PageHeader
        title={vehicle ? `${vehicle.make} ${vehicle.model}` : "Arbetsorder"}
        description={`Kod ${order.accessCode}`}
        actions={<StatusBadge status={order.status} className="px-3 py-1 text-sm" />}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Header info */}
          <DataCard title="Sammanfattning">
            <div className="grid gap-4 sm:grid-cols-3">
              <InfoRow icon={Car} label="Fordon">
                {vehicle ? (
                  <Link
                    to="/app/fordon/$id"
                    params={{ id: vehicle.id }}
                    className="text-foreground hover:underline"
                  >
                    {vehicle.make} {vehicle.model}
                    <span className="block font-mono text-xs text-muted-foreground">
                      {vehicle.plate}
                    </span>
                  </Link>
                ) : (
                  "—"
                )}
              </InfoRow>
              <InfoRow icon={User} label="Kund">
                {customer ? (
                  <Link
                    to="/app/kunder/$id"
                    params={{ id: customer.id }}
                    className="text-foreground hover:underline"
                  >
                    {customer.name}
                    <span className="block text-xs text-muted-foreground">{customer.phone}</span>
                  </Link>
                ) : (
                  "—"
                )}
              </InfoRow>
              <InfoRow icon={Wrench} label="Mekaniker">
                <Select value={order.mechanicId ?? ""} onValueChange={setMechanic}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Ej tilldelad" />
                  </SelectTrigger>
                  <SelectContent>
                    {mechanics.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </InfoRow>
            </div>
          </DataCard>

          {/* Pipeline control */}
          <DataCard title="Arbetsflöde">
            <p className="text-sm text-muted-foreground">
              Aktuell status:{" "}
              <span className="font-medium text-foreground">{STATUS_LABELS[order.status]}</span>
            </p>
            {transitions.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Arbetsordern är avslutad.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {transitions.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={s === "cancelado" ? "outline" : "default"}
                    className={s === "cancelado" ? "text-[var(--destructive)]" : undefined}
                    onClick={() => move(s)}
                  >
                    {STATUS_LABELS[s]}
                  </Button>
                ))}
              </div>
            )}
          </DataCard>

          <ProblemNotes order={order} tenantId={tenant.id} onSaved={bump} />
          {vehicle && can(user.role, "biblioteca") && isModuleEnabled(tenant, "biblioteca") && (
            <OrderTechInfoCard tenantId={tenant.id} vehicle={vehicle} />
          )}
          <Messages order={order} tenantId={tenant.id} onSaved={bump} />
          <Photos order={order} tenantId={tenant.id} onSaved={bump} />

          {/* Quote editor — hidden for roles without quote access (mechanic) */}
          {canQuote && <QuoteEditor order={order} tenant={tenant} onSaved={bump} />}

          {/* Digital inspection */}
          <InspectionEditor order={order} tenant={tenant} onSaved={bump} />

          {/* Reception check-in */}
          <CheckInEditor order={order} tenant={tenant} onSaved={bump} />
        </div>

        {/* Sidebar: billing + share */}
        <div className="space-y-4 lg:col-span-1">
          {canBill && <BillingCard order={order} tenant={tenant} onSaved={bump} />}
          {canScheduleReminder && (
            <DataCard title="Underhåll">
              <p className="text-sm text-muted-foreground">Lägg in nästa service för fordonet.</p>
              <Button size="sm" className="mt-3 w-full" onClick={() => setReminderOpen(true)}>
                <BellRing strokeWidth={1.5} />
                Lägg in nästa service
              </Button>
            </DataCard>
          )}
          <ShareCard order={order} tenantName={tenant.name} />
        </div>
      </div>

      {vehicle && (
        <ReminderFormDialog
          open={reminderOpen}
          onOpenChange={setReminderOpen}
          tenantId={tenant.id}
          vehicleId={vehicle.id}
          customerId={order.customerId}
          onSaved={bump}
        />
      )}
    </div>
  );
}

function ProblemNotes({
  order,
  tenantId,
  onSaved,
}: {
  order: WorkOrder;
  tenantId: string;
  onSaved: () => void;
}) {
  const [problem, setProblem] = useState(order.problemDescription);
  const [notes, setNotes] = useState(order.internalNotes ?? "");

  const save = () => {
    updateOrder(tenantId, order.id, {
      problemDescription: problem.trim(),
      internalNotes: notes.trim(),
    });
    toast.success("Ändringarna har sparats");
    onSaved();
  };

  const dirty = problem !== order.problemDescription || notes !== (order.internalNotes ?? "");

  return (
    <DataCard title="Beskrivning och anteckningar">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Problem / anledning</Label>
          <Textarea value={problem} onChange={(e) => setProblem(e.target.value)} maxLength={600} />
        </div>
        <div className="space-y-1.5">
          <Label>Interna anteckningar (visas inte för kunden)</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Endast för verkstadens personal…"
            maxLength={600}
          />
        </div>
        <Button size="sm" onClick={save} disabled={!dirty}>
          Spara
        </Button>
      </div>
    </DataCard>
  );
}

function Messages({
  order,
  tenantId,
  onSaved,
}: {
  order: WorkOrder;
  tenantId: string;
  onSaved: () => void;
}) {
  const [text, setText] = useState("");

  const send = () => {
    if (!text.trim()) return;
    addShopMessage(tenantId, order, text.trim());
    setText("");
    toast.success("Meddelandet har skickats till kunden");
    onSaved();
  };

  return (
    <DataCard title="Meddelanden till kunden">
      <div className="space-y-2">
        {order.messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Inga meddelanden ännu.</p>
        )}
        {order.messages.map((m) => (
          <div
            key={m.id}
            className={
              m.from === "shop"
                ? "ml-8 rounded-lg bg-secondary px-3 py-2"
                : "mr-8 rounded-lg border border-border px-3 py-2"
            }
          >
            <p className="text-sm text-foreground">{m.text}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {m.from === "shop" ? "Verkstad" : "Kund"} · {formatDateTime(m.createdAt)}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Skriv ett meddelande till kunden…"
          className="min-h-[40px]"
          maxLength={500}
        />
        <Button size="icon" onClick={send} className="shrink-0">
          <Send strokeWidth={1.5} />
        </Button>
      </div>
    </DataCard>
  );
}

function Photos({
  order,
  tenantId,
  onSaved,
}: {
  order: WorkOrder;
  tenantId: string;
  onSaved: () => void;
}) {
  const [label, setLabel] = useState<Photo["label"]>("recepcion");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (order.photos.length >= MAX_PHOTOS) {
      toast.error(`Max ${MAX_PHOTOS} foton per arbetsorder.`);
      return;
    }
    setBusy(true);
    try {
      const url = await compressImage(file);
      addOrderPhoto(tenantId, order, { url, label });
      toast.success("Fotot har lagts till");
      onSaved();
    } catch {
      toast.error("Det gick inte att behandla bilden.");
    } finally {
      setBusy(false);
    }
  };

  const remove = (photoId: string) => {
    removeOrderPhoto(tenantId, order, photoId);
    onSaved();
  };

  return (
    <DataCard title={`Foton (${order.photos.length}/${MAX_PHOTOS})`}>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={label} onValueChange={(v) => setLabel(v as Photo["label"])}>
          <SelectTrigger className="h-9 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHOTO_LABELS.map((l) => (
              <SelectItem key={l.value} value={l.value}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? (
            <Loader2 strokeWidth={1.5} className="animate-spin" />
          ) : (
            <Camera strokeWidth={1.5} />
          )}
          Lägg till foto
        </Button>
      </div>

      {order.photos.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {order.photos.map((p) => (
            <figure
              key={p.id}
              className="group relative overflow-hidden rounded-lg border border-border"
            >
              <img
                src={p.url}
                alt={PHOTO_LABEL_TEXT[p.label]}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              <figcaption className="px-2 py-1 text-[11px] text-muted-foreground">
                {PHOTO_LABEL_TEXT[p.label]}
              </figcaption>
              <button
                onClick={() => remove(p.id)}
                className="absolute right-1 top-1 hidden rounded-md bg-background/90 p-1 text-[var(--destructive)] group-hover:block"
                aria-label="Ta bort foto"
              >
                <Trash2 strokeWidth={1.5} className="h-3.5 w-3.5" />
              </button>
            </figure>
          ))}
        </div>
      )}
    </DataCard>
  );
}

const BILLABLE_STATUSES = new Set(["aprobado", "listo", "entregado"]);

function BillingCard({
  order,
  tenant,
  onSaved,
}: {
  order: WorkOrder;
  tenant: Tenant;
  onSaved: () => void;
}) {
  const invoice = getInvoiceByWorkOrderId(tenant.id, order.id);
  const billable = BILLABLE_STATUSES.has(order.status);
  const approvedCount = order.items.filter((i) => i.approval === "approved").length;

  const generate = () => {
    const created = generateInvoiceFromOrder(tenant, order);
    if (!created) {
      toast.error("Det finns inga godkända rader att fakturera.");
      return;
    }
    toast.success(`Faktura ${created.number} har skapats`);
    onSaved();
  };

  if (!invoice && !billable) return null;

  return (
    <DataCard title="Fakturering">
      {invoice ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm font-medium text-foreground">{invoice.number}</span>
            <StatusBadge status={invoice.status === "pending" ? "unpaid" : invoice.status} />
          </div>
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link to="/app/fakturering/$id" params={{ id: invoice.id }}>
              <Receipt strokeWidth={1.5} />
              Visa faktura
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            {approvedCount > 0
              ? `${approvedCount} ${approvedCount === 1 ? "godkänd rad redo" : "godkända rader redo"} att fakturera.`
              : "Inga godkända rader ännu."}
          </p>
          <Button size="sm" className="w-full" onClick={generate}>
            <Receipt strokeWidth={1.5} />
            Skapa faktura
          </Button>
        </div>
      )}
    </DataCard>
  );
}

function ShareCard({ order, tenantName }: { order: WorkOrder; tenantName: string }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/c/${order.accessCode}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Länken har kopierats");
    } catch {
      toast.error("Det gick inte att kopiera länken.");
    }
  };

  const whatsapp = () => {
    const msg = `Hej, det är ${tenantName}. Du kan följa statusen för ditt fordon här: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <DataCard title="Dela med kunden">
      <p className="text-xs text-muted-foreground">Åtkomstkod</p>
      <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-foreground">
        {order.accessCode}
      </p>
      <p className="mt-3 break-all rounded-lg border border-border bg-background-subtle px-3 py-2 text-xs text-muted-foreground">
        {link}
      </p>
      <div className="mt-3 grid gap-2">
        <Button variant="outline" onClick={copy}>
          <Copy strokeWidth={1.5} />
          Kopiera länk
        </Button>
        <Button variant="outline" onClick={whatsapp}>
          <Share2 strokeWidth={1.5} />
          Dela via WhatsApp
        </Button>
        <Link
          to="/c/$code"
          params={{ code: order.accessCode }}
          className="text-center text-xs text-muted-foreground hover:text-foreground"
        >
          Visa som kund →
        </Link>
      </div>
    </DataCard>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Car;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon strokeWidth={1.5} className="h-3.5 w-3.5" />
        {label}
      </p>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      to="/app/arbetsordrar"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft strokeWidth={1.5} className="h-4 w-4" />
      Arbetsordrar
    </Link>
  );
}
