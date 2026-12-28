import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Info, ArrowLeft } from "lucide-react";
import { MarketingLayout } from "@/components/marketing/MarketingLayout";
import { Reveal } from "@/components/marketing/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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
  const [form, setForm] = useState({ name: "", email: "", workshop: "", message: "" });

  const update =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: el formulario todavía no envía nada; conectarlo y cambiar los textos.
    setSent(true);
  };

  return (
    <MarketingLayout>
      <section className="mx-auto max-w-2xl px-6 py-16">
        {sent ? (
          <Reveal className="rounded-2xl border border-border bg-card p-10 text-center">
            <Info className="mx-auto h-12 w-12 text-muted-foreground" strokeWidth={1.5} />
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
              Din förfrågan har inte skickats
            </h1>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
              Formuläret är inte i drift ännu, så meddelandet har inte nått oss. Försök gärna igen
              senare.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild>
                <Link to="/">
                  <ArrowLeft strokeWidth={1.5} /> Till startsidan
                </Link>
              </Button>
              <Button variant="outline" onClick={() => setSent(false)}>
                Tillbaka till formuläret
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
                    value={form.workshop}
                    onChange={update("workshop")}
                    placeholder="Verkstadens namn"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Meddelande</Label>
                  <Textarea
                    id="message"
                    required
                    rows={4}
                    value={form.message}
                    onChange={update("message")}
                    placeholder="Vad skulle du vilja förbättra i din verkstad?"
                  />
                </div>
                <Button type="submit" size="lg" className="w-full">
                  Skicka förfrågan
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Formuläret är inte i drift ännu: uppgifterna skickas inte.
                </p>
              </form>
            </Reveal>
          </>
        )}
      </section>
    </MarketingLayout>
  );
}
