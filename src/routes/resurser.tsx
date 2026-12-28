import { createFileRoute, Link } from "@tanstack/react-router";
import { LifeBuoy, BookOpen, Newspaper, Mail, ArrowRight } from "lucide-react";
import { MarketingLayout } from "@/components/marketing/MarketingLayout";
import { Reveal } from "@/components/marketing/Reveal";

export const Route = createFileRoute("/resurser")({
  head: () => ({
    meta: [
      { title: "Resurser · Garage" },
      {
        name: "description",
        content:
          "Hjälpcenter, dokumentation, blogg och kontakt för Garage. Allt du behöver för att få ut mer av verkstadens program.",
      },
      { property: "og:title", content: "Resurser · Garage" },
      {
        property: "og:description",
        content: "Hjälpcenter, dokumentation, blogg och kontakt för Garage.",
      },
    ],
  }),
  component: ResourcesPage,
});

const RESOURCES = [
  {
    icon: LifeBuoy,
    title: "Hjälpcenter",
    body: "Snabbguider och svar på verkstadens vanligaste frågor.",
    to: "/kontakt" as const,
    cta: "Utforska hjälpen",
  },
  {
    icon: BookOpen,
    title: "Dokumentation",
    body: "Så ställer du in verkstaden, arbetsordrar, inspektion, offerter med mera.",
    to: "/kontakt" as const,
    cta: "Visa dokumentation",
  },
  {
    icon: Newspaper,
    title: "Blogg",
    body: "Idéer och goda råd för att driva verkstaden och få återkommande kunder.",
    to: "/kontakt" as const,
    cta: "Läs bloggen",
  },
  {
    icon: Mail,
    title: "Kontakt",
    body: "Har du frågor? Skriv till oss så svarar vi så snart vi kan.",
    to: "/kontakt" as const,
    cta: "Kontakta oss",
  },
];

function ResourcesPage() {
  return (
    <MarketingLayout>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <Reveal className="max-w-2xl">
          <span className="inline-flex items-center rounded-md border border-border bg-background-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
            Resurser
          </span>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Lär dig få ut mer av Garage
          </h1>
          <p className="mt-4 text-muted-foreground">
            Hjälp, dokumentation, nyheter och kontakt på ett och samma ställe. Avsnitten är under
            uppbyggnad och länkar tills vidare till kontaktsidan.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {RESOURCES.map((r, i) => (
            <Reveal key={r.title} delay={i * 90}>
              <Link
                to={r.to}
                className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:border-border-strong"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-foreground">
                  <r.icon strokeWidth={1.5} className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-foreground">{r.title}</h2>
                <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{r.body}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                  {r.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
