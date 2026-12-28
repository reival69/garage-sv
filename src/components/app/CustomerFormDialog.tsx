// Garage — create/edit customer dialog. All writes go through customersRepo.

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
import { Textarea } from "@/components/ui/textarea";
import { customersRepo } from "@/lib/db";
import type { Customer } from "@/types";
import { toast } from "sonner";

interface CustomerFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantId: string;
  customer?: Customer | null;
  defaultName?: string;
  onSaved?: (customer: Customer) => void;
}

interface FormState {
  name: string;
  phone: string;
  email: string;
  notes: string;
}

const EMPTY: FormState = { name: "", phone: "", email: "", notes: "" };

export function CustomerFormDialog({
  open,
  onOpenChange,
  tenantId,
  customer,
  defaultName,
  onSaved,
}: CustomerFormDialogProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<FormState>>({});

  useEffect(() => {
    if (!open) return;
    if (customer) {
      setForm({
        name: customer.name,
        phone: customer.phone,
        email: customer.email ?? "",
        notes: customer.notes ?? "",
      });
    } else {
      setForm({ ...EMPTY, name: defaultName ?? "" });
    }
    setErrors({});
  }, [open, customer, defaultName]);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    const next: Partial<FormState> = {};
    if (!form.name.trim()) next.name = "Namn är obligatoriskt.";
    if (!form.phone.trim()) next.phone = "Telefonnummer är obligatoriskt.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || undefined,
      notes: form.notes.trim() || undefined,
    };

    let saved: Customer | undefined;
    if (customer) {
      saved = customersRepo.update(tenantId, customer.id, payload);
      toast.success("Kunden har uppdaterats");
    } else {
      saved = customersRepo.create(tenantId, {
        tenantId,
        ...payload,
        createdAt: new Date().toISOString(),
      } as Omit<Customer, "id">);
      toast.success("Kunden har skapats");
    }
    if (saved) onSaved?.(saved);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{customer ? "Redigera kund" : "Ny kund"}</DialogTitle>
          <DialogDescription>
            {customer ? "Uppdatera kontaktuppgifterna." : "Lägg till en ny kund."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="c-name">Namn *</Label>
            <Input
              id="c-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="För- och efternamn"
              maxLength={120}
            />
            {errors.name && <p className="text-xs text-[var(--destructive)]">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="c-phone">Telefon *</Label>
              <Input
                id="c-phone"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="070-123 45 67"
                maxLength={30}
              />
              {errors.phone && <p className="text-xs text-[var(--destructive)]">{errors.phone}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-email">E-post</Label>
              <Input
                id="c-email"
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="kund@exempel.se"
                maxLength={150}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="c-notes">Anteckningar</Label>
            <Textarea
              id="c-notes"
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
          <Button onClick={submit}>{customer ? "Spara" : "Skapa kund"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
