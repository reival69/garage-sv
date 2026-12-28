// Garage — Suscripción. The workshop's plan, free trial and card payments
// (Stripe). Only the owner can pay or change the plan; other roles just see the
// state. When the subscription is not active, this is the only screen open.

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CreditCard, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/base/PageHeader";
import { Button } from "@/components/ui/button";
import {
  changePlan,
  openBillingPortal,
  paymentsEnabled,
  startCheckout,
} from "@/lib/api/billing.functions";
import { useAuth } from "@/lib/auth/AuthContext";
import { billingState } from "@/lib/billing";
import { plansRepo } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Plan } from "@/types";

export const Route = createFileRoute("/app/abonnemang")({
  component: SubscriptionPage,
});

function SubscriptionPage() {
  const { user, tenant, reload } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    paymentsEnabled()
      .then((r) => setEnabled(r.enabled))
      .catch(() => setEnabled(false));
  }, []);

  // Back from Stripe: the confirmation arrives a few seconds later
  useEffect(() => {
    if (typeof window === "undefined" || !window.location.search.includes("pago=ok")) return;
    window.history.replaceState(null, "", window.location.pathname);
    setWaiting(true);
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      void reload();
      if (tries >= 10) {
        clearInterval(timer);
        setWaiting(false);
      }
    }, 3000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const state = tenant ? billingState(tenant) : null;
  useEffect(() => {
    if (waiting && state?.kind === "paid") {
      setWaiting(false);
      toast.success("Betalningen är mottagen! Abonnemanget är aktivt.");
    }
  }, [waiting, state?.kind]);

  if (!tenant || !user || !state) return null;
  const isOwner = user.role === "owner";
  const plans = plansRepo.list().sort((a, b) => a.priceMonthly - b.priceMonthly);
  const current = plans.find((p) => p.id === tenant.planId);
  const hasSubscription =
    state.kind === "paid" || (state.kind === "blocked" && state.reason === "payment_failed");

  const go = async (
    key: string,
    action: () => Promise<{ ok: boolean; url: string | null; error: string | null }>,
  ) => {
    setBusy(key);
    try {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error ?? "Det gick inte att slutföra åtgärden.");
      } else if (result.url) {
        window.location.href = result.url;
        return;
      } else {
        toast.success("Planen har bytts.");
        await reload();
      }
    } catch {
      toast.error("Det gick inte att ansluta till servern.");
    }
    setBusy(null);
  };

  const choosePlan = (plan: Plan) =>
    go(plan.id, () =>
      hasSubscription && state.kind === "paid"
        ? changePlan({ data: { planId: plan.id } })
        : startCheckout({ data: { planId: plan.id } }),
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Abonnemang" description="Din Garage-plan och kortbetalning." />

      <section className="rounded-lg border border-border bg-card p-6">
        <StatusSummary state={state} planName={current?.name} waiting={waiting} />
        {isOwner && tenant.billing?.stripeCustomerId && (
          <Button
            variant="outline"
            className="mt-4"
            disabled={busy !== null}
            onClick={() => void go("portal", () => openBillingPortal())}
          >
            <CreditCard strokeWidth={1.5} />
            {busy === "portal" ? "Öppnar…" : "Hantera betalning, fakturor och uppsägning"}
            <ExternalLink strokeWidth={1.5} className="h-3.5 w-3.5" />
          </Button>
        )}
      </section>

      {state.kind !== "exempt" && (
        <section className="space-y-3">
          <h2 className="text-base font-medium text-foreground">
            {state.kind === "paid" ? "Byt plan" : "Välj din plan"}
          </h2>
          {!isOwner && (
            <p className="text-sm text-muted-foreground">
              Endast verkstadens ansvarige kan välja plan och betala.
            </p>
          )}
          {isOwner && enabled === false && (
            <p className="text-sm text-[var(--destructive)]">
              Kortbetalning är inte tillgänglig ännu. Kontakta Garage.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = plan.id === tenant.planId && state.kind === "paid";
              return (
                <div
                  key={plan.id}
                  className={cn(
                    "flex flex-col rounded-lg border bg-card p-5",
                    plan.id === tenant.planId ? "border-foreground" : "border-border",
                  )}
                >
                  <p className="text-sm font-medium text-foreground">{plan.name}</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">
                    {formatCurrency(plan.priceMonthly, "SEK")}
                    <span className="text-sm font-normal text-muted-foreground"> /mån</span>
                  </p>
                  <p className="text-xs text-muted-foreground">Inkl. moms</p>
                  <ul className="mt-3 flex-1 space-y-1 text-sm text-muted-foreground">
                    <li>Upp till {plan.limits.maxUsers} användare</li>
                    <li>Upp till {plan.limits.maxOrders} arbetsordrar</li>
                    <li>Upp till {plan.limits.maxPhotosPerOrder} foton per arbetsorder</li>
                  </ul>
                  {isOwner && (
                    <Button
                      className="mt-4"
                      variant={isCurrent ? "outline" : "default"}
                      disabled={isCurrent || busy !== null || !enabled}
                      onClick={() => void choosePlan(plan)}
                    >
                      {isCurrent ? (
                        <>
                          <Check strokeWidth={1.5} /> Din plan
                        </>
                      ) : busy === plan.id ? (
                        "Öppnar…"
                      ) : state.kind === "paid" ? (
                        "Byt till den här planen"
                      ) : (
                        "Betala med kort"
                      )}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          {isOwner && state.kind !== "paid" && (
            <p className="text-xs text-muted-foreground">
              Du betalar på Stripes säkra sida. Beloppet dras varje månad och du kan säga upp när du
              vill.
              {state.kind === "trial" &&
                state.daysLeft > 2 &&
                " Inget dras förrän provperioden är slut."}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function StatusSummary({
  state,
  planName,
  waiting,
}: {
  state: ReturnType<typeof billingState>;
  planName?: string;
  waiting: boolean;
}) {
  if (waiting) {
    return <p className="text-sm text-foreground">Bekräftar betalningen hos Stripe…</p>;
  }
  switch (state.kind) {
    case "exempt":
      return (
        <p className="text-sm text-foreground">
          Planen <strong>{planName ?? "—"}</strong> är kostnadsfri. Du behöver inte betala något.
        </p>
      );
    case "paid":
      return (
        <p className="text-sm text-foreground">
          Planen <strong>{planName ?? "—"}</strong> är aktiv.{" "}
          {state.periodEnd &&
            (state.cancelAtPeriodEnd
              ? `Uppsagd: du kan använda den till ${formatDate(state.periodEnd)}`
              : `Nästa betalning: ${formatDate(state.periodEnd)}`)}
        </p>
      );
    case "trial":
      return (
        <p className="text-sm text-foreground">
          Du har en <strong>gratis provperiod</strong>:{" "}
          {state.daysLeft === 1 ? "1 dag kvar" : `${state.daysLeft} dagar kvar`} (till{" "}
          {formatDate(state.endsAt)}). Välj en plan för att fortsätta använda Garage därefter.
        </p>
      );
    case "blocked":
      return (
        <p className="text-sm text-[var(--destructive)]">
          {state.reason === "payment_failed"
            ? "Betalningen för abonnemanget kunde inte dras. Uppdatera kortet under ”Hantera betalning” för att fortsätta arbeta. Dina uppgifter är i säkert förvar."
            : state.reason === "canceled"
              ? "Abonnemanget är uppsagt. Välj en plan för att använda Garage igen. Dina uppgifter är i säkert förvar."
              : "Provperioden är slut. Välj en plan för att fortsätta använda Garage. Dina uppgifter är i säkert förvar."}
        </p>
      );
  }
}
