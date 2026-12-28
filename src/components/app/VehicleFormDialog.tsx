// Garage — create/edit vehicle dialog. Writes go through vehiclesRepo.
// The owner can be locked (when adding from a customer profile).

import { useEffect, useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EntityCombobox } from "@/components/app/EntityCombobox";
import { customersRepo, vehiclesRepo } from "@/lib/db";
import {
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  generateUniqueVehicleAccessCode,
} from "@/lib/vehicles";
import type { FuelType, Transmission, Vehicle } from "@/types";
import { toast } from "sonner";

interface VehicleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  vehicle?: Vehicle | null;
  lockedCustomerId?: string;
  defaultCustomerId?: string;
  onSaved?: (vehicle: Vehicle) => void;
}

interface FormState {
  customerId: string;
  plate: string;
  make: string;
  model: string;
  year: string;
  km: string;
  vin: string;
  color: string;
  fuelType: string;
  transmission: string;
  displacementCc: string;
  powerHp: string;
  notes: string;
}

const NONE = "none";

const EMPTY: FormState = {
  customerId: "",
  plate: "",
  make: "",
  model: "",
  year: "",
  km: "",
  vin: "",
  color: "",
  fuelType: "",
  transmission: "",
  displacementCc: "",
  powerHp: "",
  notes: "",
};

export function VehicleFormDialog({
  open,
  onOpenChange,
  tenantId,
  vehicle,
  lockedCustomerId,
  defaultCustomerId,
  onSaved,
}: VehicleFormDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  const customers = useMemo(() => (open ? customersRepo.list(tenantId) : []), [open, tenantId]);

  useEffect(() => {
    if (!open) return;
    if (vehicle) {
      setForm({
        customerId: vehicle.customerId,
        plate: vehicle.plate,
        make: vehicle.make,
        model: vehicle.model,
        year: String(vehicle.year ?? ""),
        km: String(vehicle.km ?? ""),
        vin: vehicle.vin ?? "",
        color: vehicle.color ?? "",
        fuelType: vehicle.fuelType ?? "",
        transmission: vehicle.transmission ?? "",
        displacementCc: vehicle.displacementCc != null ? String(vehicle.displacementCc) : "",
        powerHp: vehicle.powerHp != null ? String(vehicle.powerHp) : "",
        notes: vehicle.notes ?? "",
      });
    } else {
      setForm({
        ...EMPTY,
        customerId: lockedCustomerId ?? defaultCustomerId ?? "",
      });
    }
    setErrors({});
  }, [open, vehicle, lockedCustomerId, defaultCustomerId]);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.customerId) next.customerId = "Välj en ägare.";
    if (!form.plate.trim()) next.plate = "Registreringsnummer är obligatoriskt.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = {
      customerId: form.customerId,
      plate: form.plate.trim().toUpperCase(),
      make: form.make.trim(),
      model: form.model.trim(),
      year: Number(form.year) || 0,
      km: Number(form.km) || 0,
      vin: form.vin.trim() || undefined,
      color: form.color.trim() || undefined,
      fuelType: (form.fuelType || undefined) as FuelType | undefined,
      transmission: (form.transmission || undefined) as Transmission | undefined,
      displacementCc: Number(form.displacementCc) || undefined,
      powerHp: Number(form.powerHp) || undefined,
      notes: form.notes.trim() || undefined,
    };

    let saved: Vehicle | undefined;
    if (vehicle) {
      saved = vehiclesRepo.update(tenantId, vehicle.id, payload);
      toast.success("Fordonet har uppdaterats");
    } else {
      saved = vehiclesRepo.create(tenantId, {
        tenantId,
        accessCode: generateUniqueVehicleAccessCode(),
        ...payload,
      } as Omit<Vehicle, "id">);
      toast.success("Fordonet har skapats");
    }
    if (saved) onSaved?.(saved);
    onOpenChange(false);
  };

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: c.name,
    sub: c.phone,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{vehicle ? "Redigera fordon" : "Nytt fordon"}</DialogTitle>
          <DialogDescription>
            {vehicle
              ? "Uppdatera fordonets uppgifter."
              : "Registrera ett fordon och koppla det till ägaren."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Ägare *</Label>
            {lockedCustomerId ? (
              <Input
                value={customers.find((c) => c.id === lockedCustomerId)?.name ?? "—"}
                disabled
              />
            ) : (
              <EntityCombobox
                options={customerOptions}
                value={form.customerId}
                onChange={(v) => set("customerId", v)}
                placeholder="Välj kund…"
                emptyText="Det finns inga kunder"
              />
            )}
            {errors.customerId && (
              <p className="text-xs text-[var(--destructive)]">{errors.customerId}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="v-plate">Registreringsnummer *</Label>
              <Input
                id="v-plate"
                value={form.plate}
                onChange={(e) => set("plate", e.target.value)}
                placeholder="ABC 123"
                maxLength={15}
              />
              {errors.plate && <p className="text-xs text-[var(--destructive)]">{errors.plate}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="v-color">Färg</Label>
              <Input
                id="v-color"
                value={form.color}
                onChange={(e) => set("color", e.target.value)}
                placeholder="Grå"
                maxLength={30}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="v-make">Märke</Label>
              <Input
                id="v-make"
                value={form.make}
                onChange={(e) => set("make", e.target.value)}
                placeholder="Volvo"
                maxLength={40}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="v-model">Modell</Label>
              <Input
                id="v-model"
                value={form.model}
                onChange={(e) => set("model", e.target.value)}
                placeholder="V60"
                maxLength={40}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="v-year">Årsmodell</Label>
              <Input
                id="v-year"
                type="number"
                value={form.year}
                onChange={(e) => set("year", e.target.value)}
                placeholder="2020"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="v-km">Kilometer</Label>
              <Input
                id="v-km"
                type="number"
                value={form.km}
                onChange={(e) => set("km", e.target.value)}
                placeholder="80000"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="v-vin">Chassinummer (VIN)</Label>
            <Input
              id="v-vin"
              value={form.vin}
              onChange={(e) => set("vin", e.target.value)}
              placeholder="Chassinummer (valfritt)"
              maxLength={30}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Bränsle</Label>
              <Select
                value={form.fuelType || NONE}
                onValueChange={(v) => set("fuelType", v === NONE ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ej angivet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Ej angivet</SelectItem>
                  {Object.entries(FUEL_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Växellåda</Label>
              <Select
                value={form.transmission || NONE}
                onValueChange={(v) => set("transmission", v === NONE ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ej angivet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Ej angivet</SelectItem>
                  {Object.entries(TRANSMISSION_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="v-cc">Slagvolym (cc)</Label>
              <Input
                id="v-cc"
                type="number"
                value={form.displacementCc}
                onChange={(e) => set("displacementCc", e.target.value)}
                placeholder="1600"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="v-hp">Effekt (hk)</Label>
              <Input
                id="v-hp"
                type="number"
                value={form.powerHp}
                onChange={(e) => set("powerHp", e.target.value)}
                placeholder="115"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="v-notes">Anteckningar</Label>
            <Textarea
              id="v-notes"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Mer information…"
              maxLength={500}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Avbryt
          </Button>
          <Button onClick={submit}>{vehicle ? "Spara" : "Skapa fordon"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
