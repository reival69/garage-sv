import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { activateAccount } from "@/lib/api/activate.functions";

export const Route = createFileRoute("/aktivera/$token")({
  head: () => ({
    meta: [
      { title: "Välj lösenord · Garage" },
      { name: "robots", content: "noindex" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: ActivatePage,
});

function ActivatePage() {
  const { token } = Route.useParams();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 10) return setError("Lösenordet måste ha minst 10 tecken.");
    if (password !== repeat) return setError("Lösenorden stämmer inte överens.");
    setBusy(true);
    setError("");
    try {
      const result = await activateAccount({ data: { token, password } });
      if (!result.ok) return setError(result.error);
      // Full load, so the app starts with the new session
      window.location.replace(result.role === "superadmin" ? "/admin" : "/app");
    } catch {
      setError("Det gick inte att ansluta till servern. Försök igen.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background-subtle px-6 py-12">
      <Link to="/" className="mb-6">
        <Logo className="text-lg" />
      </Link>
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 sm:p-8"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Välj lösenord</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Minst 10 tecken. Länken kan bara användas en gång.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Nytt lösenord</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="repeat-password">Upprepa lösenordet</Label>
          <Input
            id="repeat-password"
            type="password"
            autoComplete="new-password"
            required
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-[var(--destructive)]">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Sparar…" : "Spara och logga in"}
        </Button>
      </form>
    </div>
  );
}
