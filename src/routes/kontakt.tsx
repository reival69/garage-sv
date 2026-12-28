import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { MarketingLayout } from "@/components/marketing/MarketingLayout";
import { Reveal } from "@/components/marketing/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendDemoRequest } from "@/lib/api/contact.functions";

export const Route = createFileRoute("/kontakt")({
  head: () => ({
    meta: [
      { title: "Boka demo · Garage" },
      {
        name: "description",
        content:
          "Boka en demo av Garage. Berätta om din verkstad så visar vi hur du får ordning på arbetet och håller kunden uppdaterad.",
      },
      { property: "og:title", content: "Boka demo · Garage" },
      {
        property: "og:description",
        content: "Boka en demo av Garage och se hur du får ordning i verkstaden.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    workshop: "",
    message: "",
    extra: "",
  });

  const update =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (!form.name.trim() || !form.message.trim()) {
      setError("Fyll i ditt namn och ett meddelande.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const result = await sendDemoRequest({ data: form });
      if (result.ok) setSent(true);
      else setError(result.error);
    } catch {
      setError("Det gick inte att skicka förfrågan. Kontrollera uppgifterna och försök igen.");
    } finally {
      setSending(false);
    }
  };

  return (
    <MarketingLayout>
      <section className="mx-auto max-w-2xl px-6 py-16">
        {sent ? (
          <Reveal className="rounded-2xl border border-border bg-card p-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-success" strokeWidth={1.5} />
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
              Tack, din förfrågan är skickad!
            </h1>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Vi har tagit emot ditt meddelande och svarar till {form.email}.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild>
                <Link to="/">
                  <ArrowLeft strokeWidth={1.5} /> Till startsidan
                </Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setForm((f) => ({ ...f, message: "" }));
                  setSent(false);
                }}
              >
                Skicka en ny förfrågan
              </Button>
            </div>
          </Reveal>
        ) : (
          <>
            <Reveal className="max-w-xl">
              <span className="inline-flex items-center rounded-md border border-border bg-background-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
                Kontakt
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                Boka en demo
              </h1>
              <p className="mt-4 text-muted-foreground">
                Berätta om din verkstad så visar vi Garage i praktiken. Utan förpliktelser.
              </p>
            </Reveal>

            <Reveal delay={100} className="mt-10">
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8"
              >
                <div className="space-y-2">
                  <Label htmlFor="name">Namn</Label>
                  <Input
                    id="name"
                    maxLength={120}
                    required
                    value={form.name}
                    onChange={update("name")}
                    placeholder="Ditt namn"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">E-post</Label>
                  <Input
                    id="email"
                    maxLength={200}
                    type="email"
                    required
                    value={form.email}
                    onChange={update("email")}
                    placeholder="du@exempel.se"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="workshop">Verkstad</Label>
                  <Input
                    id="workshop"
                    maxLength={120}
                    value={form.workshop}
                    onChange={update("workshop")}
                    placeholder="Verkstadens namn"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Meddelande</Label>
                  <Textarea
                    id="message"
                    maxLength={3000}
                    required
                    rows={4}
                    value={form.message}
                    onChange={update("message")}
                    placeholder="Vad skulle du vilja förbättra i din verkstad?"
                  />
                </div>
                {/* Hidden from people; only spam bots fill it in */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="extra">Extra</label>
                  <input
                    id="extra"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.extra}
                    onChange={update("extra")}
                  />
                </div>
                {error && (
                  <p role="alert" className="text-sm text-[var(--destructive)]">
                    {error}
                  </p>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={sending}>
                  {sending ? "Skickar…" : "Skicka förfrågan"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Vi använder uppgifterna för att besvara din förfrågan. Läs vår{" "}
                  <Link to="/integritet" className="underline underline-offset-2">
                    integritetspolicy
                  </Link>
                  .
                </p>
              </form>
            </Reveal>
          </>
        )}
      </section>
    </MarketingLayout>
  );
}
