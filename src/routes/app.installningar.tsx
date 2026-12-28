// Garage — Configuración del taller. Edita datos generales, fiscales, moneda/IVA,
// marca (acento + logo) y horario de atención del tenant activo. Guarda vía
// tenantsRepo.update y refresca la sesión para que el cambio se propague a
// cabecera, factura y vista cliente. Todo local y simulado.

import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Upload, Trash2, Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/base/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth/AuthContext";
import { tenantsRepo } from "@/lib/db";
import { compressImage } from "@/lib/image";
import { TOGGLEABLE_MODULES, isModuleEnabled, type ToggleableModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { BusinessDay } from "@/types";

export const Route = createFileRoute("/app/installningar")({
  component: ConfigPage,
});

const CURRENCIES = ["SEK", "NOK", "DKK", "EUR", "USD", "GBP"];

const ACCENT_PRESETS = ["#101010", "#2F6FED", "#0F766E", "#B45309", "#7C3AED", "#DC2626"];

const DAY_LABELS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];

// Labels + helper text for the optional, toggleable modules.
const MODULE_INFO: Record<ToggleableModule, { label: string; description: string }> = {
  stock: { label: "Lager", description: "Reservdelslager och aviseringar vid lågt saldo." },
  mensajes: { label: "Meddelanden", description: "Chattinkorg med kunderna, en per arbetsorder." },
  agentes: {
    label: "Agenter",
    description: "Assistent som sköter inkorgen automatiskt. Kräver Meddelanden.",
  },
  recordatorios: { label: "Påminnelser", description: "Service och dokument som går ut." },
  resenas: { label: "Omdömen", description: "Kundernas betyg efter utlämning." },
  biblioteca: {
    label: "Tekniskt bibliotek",
    description: "Verkstadens tekniska PDF-filer, sökbara sida för sida.",
  },
  reserva_online: {
    label: "Onlinebokning",
    description: "Bokningsguide på verkstadens publika sida.",
  },
};

// Core modules — always active (informative, no switch).
const CORE_MODULE_LABELS = [
  "Start",
  "Arbetsordrar",
  "Kunder",
  "Fordon",
  "Bokningar",
  "Offerter",
  "Fakturering",
  "Tjänster",
  "Personal",
  "Inställningar",
];

function defaultHours(): BusinessDay[] {
  return DAY_LABELS.map((_, i) => ({
    open: i < 5,
    from: "09:00",
    to: "18:00",
  }));
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-6">
      <div className="mb-4">
        <h2 className="text-base font-medium text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function ConfigPage() {
  const { tenant, refresh } = useAuth();

  const primaryLocation = tenant?.locations[0];

  const [name, setName] = useState(tenant?.name ?? "");
  const [address, setAddress] = useState(primaryLocation?.address ?? "");
  const [phone, setPhone] = useState(tenant?.phone ?? primaryLocation?.phone ?? "");
  const [email, setEmail] = useState(tenant?.email ?? "");
  const [legalName, setLegalName] = useState(tenant?.legalName ?? "");
  const [taxId, setTaxId] = useState(tenant?.taxId ?? "");
  const [currency, setCurrency] = useState(tenant?.currency ?? "SEK");
  const [taxPct, setTaxPct] = useState(String(Math.round((tenant?.taxRate ?? 0.25) * 100)));
  const [accentColor, setAccentColor] = useState(tenant?.accentColor ?? "#101010");
  const [logoUrl, setLogoUrl] = useState<string | undefined>(tenant?.logoUrl);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(tenant?.googleReviewUrl ?? "");
  const [hours, setHours] = useState<BusinessDay[]>(
    tenant?.businessHours && tenant.businessHours.length === 7
      ? tenant.businessHours
      : defaultHours(),
  );
  const [enabledModules, setEnabledModules] = useState<Partial<Record<string, boolean>>>(() => {
    const init: Partial<Record<string, boolean>> = {};
    for (const m of TOGGLEABLE_MODULES) init[m] = isModuleEnabled(tenant, m);
    return init;
  });
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!tenant) return null;

  const setDay = (i: number, patch: Partial<BusinessDay>) => {
    setHours((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  };

  const onLogoFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setLogoUrl(compressed);
    } catch {
      toast.error("Det gick inte att behandla bilden.");
    }
  };

  const save = () => {
    if (!name.trim()) {
      toast.error("Verkstadens namn är obligatoriskt.");
      return;
    }
    setSaving(true);
    const taxRate = Math.min(100, Math.max(0, Number(taxPct) || 0)) / 100;
    const locations = tenant.locations.map((loc, idx) =>
      idx === 0
        ? { ...loc, address: address.trim() || undefined, phone: phone.trim() || undefined }
        : loc,
    );
    tenantsRepo.update(tenant.id, {
      name: name.trim(),
      legalName: legalName.trim() || undefined,
      taxId: taxId.trim() || undefined,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      currency,
      taxRate,
      accentColor,
      logoUrl,
      googleReviewUrl: googleReviewUrl.trim() || undefined,
      businessHours: hours,
      locations,
      enabledModules,
    });
    refresh();
    setSaving(false);
    toast.success("Inställningarna har sparats.");
  };

  return (
    <div style={{ ["--talleo-accent" as string]: accentColor } as React.CSSProperties}>
      <PageHeader
        title="Inställningar"
        description="Verkstadens uppgifter, fakturering och varumärke."
        actions={
          <Button onClick={save} disabled={saving}>
            <Check strokeWidth={1.5} />
            Spara ändringar
          </Button>
        }
      />

      <div className="space-y-5">
        <BookingLinkSection
          slug={tenant.slug}
          enabled={isModuleEnabled(tenant, "reserva_online")}
        />

        <Section title="Verkstadens uppgifter">
          <Field label="Namn">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Adress">
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Gatuadress, postnummer och ort"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telefon">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="E-post">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="verkstad@exempel.se"
              />
            </Field>
          </div>
        </Section>

        <Section title="Företagsuppgifter" description="Visas på fakturorna.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Företagsnamn">
              <Input
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Företagets registrerade namn"
              />
            </Field>
            <Field label="Organisationsnummer / momsnr">
              <Input value={taxId} onChange={(e) => setTaxId(e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Valuta och moms" description="Påverkar offerter, fakturor och kundvyn.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Valuta">
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Moms (%)">
              <Input
                type="number"
                min={0}
                max={100}
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
              />
            </Field>
          </div>
        </Section>

        <Section title="Märke" description="Verkstadens accentfärg och logotyp.">
          <Field label="Accentfärg">
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  className={cn(
                    "h-8 w-8 rounded-md border-2 transition-colors",
                    accentColor.toLowerCase() === c.toLowerCase()
                      ? "border-foreground"
                      : "border-border",
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                />
              ))}
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-border bg-background"
                aria-label="Egen färg"
              />
            </div>
          </Field>

          <div className="flex items-center gap-3 rounded-md border border-border bg-background-subtle p-3">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span className="text-sm font-medium text-foreground">
              Förhandsvisning av accentfärgen
            </span>
            <Button size="sm" className="ml-auto">
              Exempel
            </Button>
          </div>

          <Field label="Logotyp">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-md border border-border bg-background">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logotyp" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs text-muted-foreground">Garage</span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onLogoFile(e.target.files?.[0])}
                />
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload strokeWidth={1.5} />
                  Ladda upp logotyp
                </Button>
                {logoUrl && (
                  <Button variant="ghost" size="sm" onClick={() => setLogoUrl(undefined)}>
                    <Trash2 strokeWidth={1.5} />
                    Ta bort
                  </Button>
                )}
              </div>
            </div>
          </Field>
        </Section>

        <Section
          title="Omdömen"
          description="Google-länk som visas för nöjda kunder (högt betyg) i deras vy."
        >
          <Field label="Länk till Google-omdömen">
            <Input
              type="url"
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/..."
            />
          </Field>
        </Section>

        <Section
          title="Moduler"
          description="Slå på eller av verkstadens valfria funktioner. En avstängd modul döljs bara; inga uppgifter raderas."
        >
          <div className="space-y-2">
            {TOGGLEABLE_MODULES.map((m) => {
              const info = MODULE_INFO[m];
              const mensajesOff = (enabledModules["mensajes"] ?? true) === false;
              const blockedByDep = m === "agentes" && mensajesOff;
              const on = blockedByDep ? false : (enabledModules[m] ?? true);
              return (
                <div
                  key={m}
                  className="flex items-center justify-between gap-3 rounded-md border border-border-subtle px-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{info.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {info.description}
                      {blockedByDep && " (Meddelanden är avstängt)"}
                    </p>
                  </div>
                  <Switch
                    checked={on}
                    disabled={blockedByDep}
                    onCheckedChange={(v) => setEnabledModules((prev) => ({ ...prev, [m]: v }))}
                    aria-label={info.label}
                  />
                </div>
              );
            })}
          </div>

          <div className="rounded-md border border-border-subtle bg-background-subtle p-3">
            <p className="text-xs font-medium text-foreground">Alltid aktiva</p>
            <p className="mt-1 text-xs text-muted-foreground">{CORE_MODULE_LABELS.join(" · ")}</p>
          </div>
        </Section>

        <Section title="Öppettider" description="Dagar och tider då verkstaden har öppet.">
          <div className="space-y-2">
            {hours.map((day, i) => (
              <div
                key={DAY_LABELS[i]}
                className="flex flex-wrap items-center gap-3 rounded-md border border-border-subtle px-3 py-2"
              >
                <div className="flex w-28 items-center gap-2">
                  <Switch checked={day.open} onCheckedChange={(v) => setDay(i, { open: v })} />
                  <span className="text-sm font-medium text-foreground">{DAY_LABELS[i]}</span>
                </div>
                {day.open ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={day.from}
                      onChange={(e) => setDay(i, { from: e.target.value })}
                      className="h-9 w-28"
                    />
                    <span className="text-sm text-muted-foreground">–</span>
                    <Input
                      type="time"
                      value={day.to}
                      onChange={(e) => setDay(i, { to: e.target.value })}
                      className="h-9 w-28"
                    />
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Stängt</span>
                )}
              </div>
            ))}
          </div>
        </Section>

        <div className="flex justify-end pb-4">
          <Button onClick={save} disabled={saving}>
            <Check strokeWidth={1.5} />
            Spara ändringar
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The public page where customers book an appointment, ready to copy and share. */
function BookingLinkSection({ slug, enabled }: { slug: string; enabled: boolean }) {
  const url = typeof window === "undefined" ? `/t/${slug}` : `${window.location.origin}/t/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Länken har kopierats");
    } catch {
      toast.error("Det gick inte att kopiera. Markera länken och kopiera den manuellt.");
    }
  };
  return (
    <Section
      title="Din bokningssida"
      description="Dela länken med dina kunder (webb, WhatsApp, Google, sociala medier) så kan de boka tid utan att registrera sig."
    >
      {enabled ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            readOnly
            value={url}
            className="min-w-0 flex-1"
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button type="button" variant="outline" onClick={() => void copy()}>
            <Copy strokeWidth={1.5} /> Kopiera
          </Button>
          <Button type="button" variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLink strokeWidth={1.5} /> Öppna
            </a>
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Onlinebokningen är avstängd. Slå på den under ”Moduler” (längre ned) så att kunderna kan
          boka tid.
        </p>
      )}
    </Section>
  );
}
