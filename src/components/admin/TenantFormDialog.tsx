// Garage — create/edit tenant dialog for the Superadmin panel. Mirrors the
// seed shape: name, slug, currency, tax rate, plan, accent color and a single
// location. When creating, it also sets up the owner's login (email + password).

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { trialEnd } from "@/lib/billing";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTenant, ownerUserForTenant, updateTenant, type TenantInput } from "@/lib/admin";
import { setPassword } from "@/lib/api/data.functions";
import { flush } from "@/lib/db/storage";
import type { Plan, Tenant } from "@/types";
import { toast } from "sonner";

interface TenantFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plans: Plan[];
  /** When set, edits this tenant instead of creating one. */
  tenant?: Tenant | null;
  onSaved?: () => void;
}

const CURRENCIES = ["SEK", "NOK", "DKK", "EUR", "USD", "GBP"];

const ACCENTS = ["#2F6FED", "#0F766E", "#B45309", "#7C3AED", "#DB2777", "#0891B2"];

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function TenantFormDialog({
  open,
  onOpenChange,
  plans,
  tenant,
  onSaved,
}: TenantFormDialogProps) {
  const isEdit = !!tenant;
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [currency, setCurrency] = useState("SEK");
  const [taxPct, setTaxPct] = useState("25");
  const [planId, setPlanId] = useState("");
  const [accentColor, setAccentColor] = useState(ACCENTS[0]);
  const [locationName, setLocationName] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [freeForever, setFreeForever] = useState(false);
  const [trialDate, setTrialDate] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (tenant) {
      setName(tenant.name);
      setSlug(tenant.slug);
      setCurrency(tenant.currency);
      setTaxPct(String(Math.round(tenant.taxRate * 100)));
      setPlanId(tenant.planId);
      setFreeForever(!!tenant.billing?.exempt);
      setTrialDate(trialEnd(tenant).slice(0, 10));
      setAccentColor(tenant.accentColor);
      setLocationName(tenant.locations[0]?.name ?? "");
      setLocationAddress(tenant.locations[0]?.address ?? "");
      setSlugTouched(true);
    } else {
      setName("");
      setSlug("");
      setCurrency("SEK");
      setTaxPct("25");
      setPlanId(plans[0]?.id ?? "");
      setAccentColor(ACCENTS[0]);
      setLocationName("");
      setLocationAddress("");
      setFreeForever(false);
      setTrialDate("");
      setOwnerName("");
      setOwnerEmail("");
      setOwnerPassword("");
      setSlugTouched(false);
    }
  }, [open, tenant, plans]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSubmit = async () => {
    if (!name.trim()) return setError("Namn är obligatoriskt.");
    if (!slug.trim()) return setError("Webbadressen (slug) är obligatorisk.");
    if (!planId) return setError("Välj en plan.");
    if (!locationName.trim()) return setError("Platsen är obligatorisk.");
    if (!isEdit) {
      if (!ownerName.trim()) return setError("Ange den ansvariges namn.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim()))
        return setError("Ange en giltig e-postadress för den ansvarige.");
      if (ownerPassword.length < 10) return setError("Lösenordet måste ha minst 10 tecken.");
    }

    const taxRate = Math.max(0, Math.min(100, Number(taxPct) || 0)) / 100;
    const input: TenantInput = {
      name,
      slug: slugify(slug),
      currency,
      taxRate,
      planId,
      accentColor,
      locationName,
      locationAddress,
      ownerName,
      ownerEmail,
      freeForever,
      trialEndsAt: trialDate ? new Date(`${trialDate}T23:59:59`).toISOString() : undefined,
    };

    if (isEdit && tenant) {
      updateTenant(tenant.id, input);
      toast.success("Verkstaden har uppdaterats");
      onOpenChange(false);
      onSaved?.();
      return;
    }

    setSaving(true);
    try {
      const created = createTenant(input);
      const owner = ownerUserForTenant(created.id);
      // The owner must exist on the server before it can get a password
      await flush();
      const result = owner
        ? await setPassword({ data: { userId: owner.id, password: ownerPassword } })
        : { ok: false, error: "Användaren för den ansvarige skapades inte." };
      if (result.ok) {
        toast.success("Verkstaden har skapats. Den ansvarige kan nu logga in.");
      } else {
        toast.error(`Verkstaden har skapats, men lösenordet saknas: ${result.error}`);
      }
      onOpenChange(false);
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Redigera verkstad" : "Ny verkstad"}</DialogTitle>
          <DialogDescription>Ange verkstadens uppgifter och huvudadress.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Namn</Label>
              <Input
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Bergströms Bilverkstad"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Webbadress (slug)</Label>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="bergstroms"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Valuta</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label>Moms (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Plan</Label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Accentfärg</Label>
            <div className="flex flex-wrap gap-2">
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  aria-label={`Accentfärg ${c}`}
                  className="h-8 w-8 rounded-md border-2 transition-transform hover:scale-105"
                  style={{
                    backgroundColor: c,
                    borderColor: accentColor === c ? "var(--foreground)" : "transparent",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Plats</Label>
              <Input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Stockholm"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Adress</Label>
              <Input
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="Verkstadsgatan 12"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Alltid gratis</p>
                <p className="text-xs text-muted-foreground">Verkstaden behöver aldrig betala.</p>
              </div>
              <Switch checked={freeForever} onCheckedChange={setFreeForever} />
            </div>
            {isEdit && !freeForever && (
              <div className="space-y-1.5">
                <Label>Provperioden slutar</Label>
                <Input
                  type="date"
                  value={trialDate}
                  onChange={(e) => setTrialDate(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Ändra datumet för att ge fler provdagar. Påverkar inte verkstäder som redan
                  betalar med kort.
                </p>
              </div>
            )}
            {!isEdit && !freeForever && (
              <p className="text-xs text-muted-foreground">
                Verkstaden får 14 dagars gratis provperiod och måste därefter betala med kort.
              </p>
            )}
          </div>

          {!isEdit && (
            <div className="space-y-3 rounded-md border p-3">
              <p className="text-sm font-medium">Inloggning för verkstadens ansvarige</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Namn</Label>
                  <Input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Johan Bergström"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>E-post</Label>
                  <Input
                    type="email"
                    autoComplete="off"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="johan@verkstaden.se"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Första lösenord</Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Minst 10 tecken"
                />
                <p className="text-xs text-muted-foreground">
                  Ge det till den ansvarige, som kan byta det under Mitt konto.
                </p>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Avbryt
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={saving}>
            {isEdit ? "Spara ändringar" : saving ? "Skapar…" : "Skapa verkstad"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
