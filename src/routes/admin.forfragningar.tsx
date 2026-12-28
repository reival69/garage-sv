import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Inbox, Mail, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/base/EmptyState";
import { PageHeader } from "@/components/base/PageHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthContext";
import { demoRequestsRepo } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DemoRequest } from "@/types";

export const Route = createFileRoute("/admin/forfragningar")({
  component: AdminRequests,
});

/** New requests first, then the most recent. */
function sorted(): DemoRequest[] {
  return demoRequestsRepo
    .list()
    .sort((a, b) =>
      a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === "new" ? -1 : 1,
    );
}

function AdminRequests() {
  const { ready, reload, refresh } = useAuth();
  const [requests, setRequests] = useState<DemoRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<DemoRequest | null>(null);

  // Requests arrive while the panel is open: ask the server for the latest ones
  const fetchLatest = useCallback(async () => {
    setLoading(true);
    try {
      await reload();
    } catch {
      toast.error("Det gick inte att ansluta till servern.");
    } finally {
      setRequests(sorted());
      setLoading(false);
    }
  }, [reload]);

  useEffect(() => {
    if (ready) void fetchLatest();
  }, [ready, fetchLatest]);

  const changed = () => {
    setRequests(sorted());
    refresh(); // updates the counter in the menu
  };

  const toggle = (r: DemoRequest) => {
    demoRequestsRepo.update(r.id, { status: r.status === "new" ? "handled" : "new" });
    changed();
  };

  const remove = () => {
    if (!deleting) return;
    demoRequestsRepo.remove(deleting.id);
    setDeleting(null);
    changed();
  };

  return (
    <div>
      <PageHeader
        title="Förfrågningar"
        description="Meddelanden från kontaktformuläret på webbplatsen."
        actions={
          <Button variant="outline" onClick={() => void fetchLatest()} disabled={loading}>
            <RefreshCw strokeWidth={1.5} className={cn(loading && "animate-spin")} />
            Uppdatera
          </Button>
        }
      />

      {requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={loading ? "Laddar…" : "Inga förfrågningar"}
          description="När någon skickar formuläret på kontaktsidan visas det här."
        />
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li
              key={r.id}
              className={cn(
                "rounded-xl border border-border bg-card p-5",
                r.status === "handled" && "opacity-60",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {r.name}
                    {r.workshop ? ` · ${r.workshop}` : ""}
                  </p>
                  <p className="break-all text-xs text-muted-foreground">
                    {r.email} · {formatDateTime(r.createdAt)}
                  </p>
                </div>
                <span className="rounded-md border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {r.status === "new" ? "Ny" : "Hanterad"}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-foreground">
                {r.message}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild size="sm">
                  <a
                    href={`mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent("Din förfrågan om Garage")}`}
                  >
                    <Mail strokeWidth={1.5} />
                    Svara via e-post
                  </a>
                </Button>
                <Button size="sm" variant="outline" onClick={() => toggle(r)}>
                  {r.status === "new" ? (
                    <Check strokeWidth={1.5} />
                  ) : (
                    <RotateCcw strokeWidth={1.5} />
                  )}
                  {r.status === "new" ? "Markera som hanterad" : "Markera som ny"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDeleting(r)}
                  className="text-[var(--destructive)] hover:text-[var(--destructive)]"
                >
                  <Trash2 strokeWidth={1.5} />
                  Ta bort
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ta bort förfrågan?</AlertDialogTitle>
            <AlertDialogDescription>
              Meddelandet från {deleting?.name} raderas. Åtgärden går inte att ångra.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={remove}>Ta bort</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
