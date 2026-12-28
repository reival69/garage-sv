import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "warning" | "danger" | "accent";

interface StatusMeta {
  label: string;
  tone: Tone;
}

// Central dictionary: every domain status -> Spanish label + visual tone.
const STATUS_MAP: Record<string, StatusMeta> = {
  // WorkOrderStatus
  recibido: { label: "Mottagen", tone: "neutral" },
  diagnostico: { label: "Felsökning", tone: "accent" },
  presupuesto_enviado: { label: "Offert skickad", tone: "warning" },
  aprobado: { label: "Godkänd", tone: "accent" },
  en_reparacion: { label: "Under reparation", tone: "accent" },
  listo: { label: "Klar", tone: "success" },
  entregado: { label: "Utlämnad", tone: "neutral" },
  cancelado: { label: "Avbruten", tone: "danger" },
  // AppointmentStatus
  programada: { label: "Bokad", tone: "neutral" },
  confirmada: { label: "Bekräftad", tone: "accent" },
  en_taller: { label: "På verkstaden", tone: "accent" },
  completada: { label: "Slutförd", tone: "success" },
  no_show: { label: "Uteblev", tone: "danger" },
  // Invoice status
  pending: { label: "Väntar", tone: "warning" },
  unpaid: { label: "Obetald", tone: "warning" }, // a pending invoice
  paid: { label: "Betald", tone: "success" },
  partial: { label: "Delvis betald", tone: "warning" },
  // Quote line approval
  approved: { label: "Godkänd", tone: "success" },
  rejected: { label: "Avböjd", tone: "danger" },
  // Tenant / generic
  active: { label: "Aktiv", tone: "success" },
  suspended: { label: "Avstängd", tone: "danger" },
  // Inspection severity
  ok: { label: "OK", tone: "success" },
  atencion: { label: "Bör åtgärdas", tone: "warning" },
  critico: { label: "Kritiskt", tone: "danger" },
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-background-subtle text-muted-foreground border-border",
  success:
    "border-transparent text-[var(--success)] bg-[color-mix(in_srgb,var(--success)_12%,transparent)]",
  warning:
    "border-transparent text-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_12%,transparent)]",
  danger:
    "border-transparent text-[var(--destructive)] bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)]",
  accent:
    "border-transparent text-[var(--talleo-accent)] bg-[color-mix(in_srgb,var(--talleo-accent)_12%,transparent)]",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = STATUS_MAP[status] ?? { label: status, tone: "neutral" as Tone };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[meta.tone],
        className,
      )}
    >
      {meta.label}
    </span>
  );
}
