// Garage — superadmin: see and change a workshop owner's login (email and password).
// If the workshop has no owner yet, it creates one.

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
import { ownerUserForTenant } from "@/lib/admin";
import { setPassword } from "@/lib/api/data.functions";
import { usersRepo } from "@/lib/db";
import { flush } from "@/lib/db/storage";
import type { Tenant } from "@/types";
import { toast } from "sonner";

interface OwnerAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenant: Tenant | null;
  onSaved?: () => void;
}

export function OwnerAccessDialog({ open, onOpenChange, tenant, onSaved }: OwnerAccessDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPw] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const owner = tenant ? ownerUserForTenant(tenant.id) : undefined;

  useEffect(() => {
    if (!open) return;
    setName(owner?.name ?? "");
    setEmail(owner?.email ?? "");
    setPw("");
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tenant]);

  if (!tenant) return null;

  const save = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) return setError("Ange den ansvariges namn.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))
      return setError("Ange en giltig e-postadress.");
    if (!owner && password.length < 10) return setError("Lösenordet måste ha minst 10 tecken.");
    if (password && password.length < 10) return setError("Lösenordet måste ha minst 10 tecken.");
    const taken = usersRepo
      .list()
      .some((u) => u.id !== owner?.id && u.email.toLowerCase() === cleanEmail);
    if (taken) return setError("E-postadressen används redan av en annan användare.");

    setSaving(true);
    setError("");
    try {
      let userId = owner?.id;
      if (owner) {
        if (owner.email !== cleanEmail || owner.name !== name.trim() || owner.active === false) {
          usersRepo.update(owner.id, { email: cleanEmail, name: name.trim(), active: true });
        }
      } else {
        userId = usersRepo.create({
          tenantId: tenant.id,
          name: name.trim(),
          email: cleanEmail,
          role: "owner",
          active: true,
          locationId: tenant.locations[0]?.id,
        }).id;
      }
      // The user must be saved on the server before it can get a password
      await flush();
      if (password && userId) {
        const result = await setPassword({ data: { userId, password } });
        if (!result.ok) return setError(result.error ?? "Det gick inte att spara lösenordet.");
      }
      toast.success(
        password
          ? "Inloggningen är sparad. Det går nu att logga in med det nya lösenordet."
          : "Uppgifterna har sparats.",
      );
      onSaved?.();
      onOpenChange(false);
    } catch {
      setError("Det gick inte att ansluta till servern.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Inloggning för ansvarig</DialogTitle>
          <DialogDescription>
            {tenant.name}:{" "}
            {owner
              ? "e-postadress för inloggning och nytt lösenord."
              : "verkstaden har ingen ansvarig ännu; skapa en här."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="oa-name">Namn</Label>
            <Input id="oa-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oa-email">E-post för inloggning</Label>
            <Input
              id="oa-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="oa-password">{owner ? "Nytt lösenord" : "Lösenord"}</Label>
            <Input
              id="oa-password"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={password}
              onChange={(e) => setPw(e.target.value)}
              placeholder={owner ? "Lämna tomt för att behålla det nuvarande" : "Minst 10 tecken"}
            />
            <p className="text-xs text-muted-foreground">
              Lösenordet visas medan du skriver så att du kan kopiera det och ge det till den
              ansvarige.
            </p>
          </div>
          {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Avbryt
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Sparar…" : "Spara"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
