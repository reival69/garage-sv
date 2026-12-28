import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  MessageSquareText,
  ScanLine,
  FileSignature,
  CalendarClock,
  Receipt,
  BellRing,
  Building2,
  Check,
  Star,
  Clock,
  ShieldCheck,
  PhoneOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { MarketingLayout } from "@/components/marketing/MarketingLayout";
import { Reveal } from "@/components/marketing/Reveal";
import { KanbanMockup, InspectionCard, FlowDiagram } from "@/components/marketing/graphics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Garage — Styr verkstaden och håll kunden uppdaterad" },
      {
        name: "description",
        content:
          "Garage samlar arbetsordrar, digital inspektion, offerter med godkännande, onlinebokning och fakturering. Dina kunder följer sin bil i realtid med en kod.",
      },
      { property: "og:title", content: "Garage — Program för bilverkstäder" },
      {
        property: "og:description",
        content:
          "Arbetsordrar, DVI, offerter med underskrift, onlinebokning och fakturering. Kunden följer sin bil med en kod, utan registrering.",
      },
    ],
  }),
  component: Landing,
});

/* -------------------------------------------------------------------------- */

const TRUST = ["Norra Garaget", "BilExpress", "Vegas Bilservice", "MekPro", "HjulVia", "Boxbilen"];

const PAINS = [
  {
    icon: PhoneOff,
    title: "Telefonen ringer oavbrutet",
    body: "”Är min bil klar?” Garage uppdaterar kunden i realtid och samtalen blir färre.",
  },
  {
    icon: ClipboardList,
    title: "Rörigt bland arbetsordrarna",
    body: "Du tappar tråden mellan papper och WhatsApp. Få en tydlig tavla från Mottagen till Utlämnad.",
  },
  {
    icon: ShieldCheck,
    title: "Offerter utan godkännande",
    body: "Jobb utan skriftligt OK. Kunden godkänner och skriver under i mobilen, och allt dokumenteras.",
  },
];

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Arbetsordrar med tydligt flöde",
    body: "Varje reparation från Mottagen till Utlämnad, med status, foton och ansvarig.",
  },
  {
    icon: MessageSquareText,
    title: "Kundvy med kod",
    body: "Kunden loggar in med en kod på 6 tecken i mobilen. Utan registrering.",
  },
  {
    icon: ScanLine,
    title: "Digital inspektion (DVI)",
    body: "Trafikljus OK / bör åtgärdas / kritiskt med foton för varje kontrollpunkt.",
  },
  {
    icon: FileSignature,
    title: "Offerter med underskrift",
    body: "Kunden godkänner och skriver under i mobilen. Garanti per rad.",
  },
  {
    icon: CalendarClock,
    title: "Onlinebokning",
    body: "Din publika sida tar emot bokningar som hamnar direkt i verkstadens kalender.",
  },
  {
    icon: Receipt,
    title: "Fakturering",
    body: "Från arbetsorder till utskriftsklar faktura med ett klick, med fordonets historik.",
  },
  {
    icon: BellRing,
    title: "Servicepåminnelser",
    body: "Påminnelser efter datum eller körsträcka så att kunden kommer tillbaka i tid.",
  },
  {
    icon: Building2,
    title: "Flera verkstäder och valutor",
    body: "Hantera flera verkstäder och valutor på en och samma plattform.",
  },
];

const AUDIENCES = [
  {
    title: "För verkstaden",
    body: "Planera dagens arbete, fördela uppgifter och lämna ut bilarna snabbare och smidigare.",
  },
  {
    title: "För kunden",
    body: "Följer sin bil i realtid, godkänner offerter och sparar sina fakturor.",
  },
  {
    title: "För plattformen",
    body: "Administrera flera verkstäder, planer och gränser från en enda central panel.",
  },
];

const PLANS = [
  {
    name: "Bas",
    price: "299",
    featured: false,
    blurb: "För att börja skapa ordning i verkstaden.",
    limits: ["Upp till 50 arbetsordrar/mån", "3 användare", "6 foton per arbetsorder"],
  },
  {
    name: "Pro",
    price: "799",
    featured: true,
    blurb: "Den bästa balansen för verkstäder i full gång.",
    limits: [
      "Upp till 300 arbetsordrar/mån",
      "10 användare",
      "15 foton per arbetsorder",
      "Onlinebokning",
    ],
  },
  {
    name: "Premium",
    price: "1 499",
    featured: false,
    blurb: "För stora verkstäder med flera anläggningar.",
    limits: [
      "Upp till 2 000 arbetsordrar/mån",
      "50 användare",
      "40 foton per arbetsorder",
      "Flera verkstäder",
    ],
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Sedan vi började med Garage har samtalen om ”är den klar?” halverats. Kunden ser allt själv.",
    name: "Maria Lindgren",
    role: "Norra Garaget",
  },
  {
    quote:
      "Inspektionen med trafikljus och foton har gett oss större förtroende. Kunderna godkänner offerter utan diskussion.",
    name: "Daniel Forslund",
    role: "BilExpress",
  },
  {
    quote: "Onlinebokningen var igång direkt. Nu hamnar bokningarna i kalendern av sig själva.",
    name: "Linnea Öberg",
    role: "Vegas Bilservice",
  },
];

const FAQ = [
  {
    q: "Behöver jag installera något?",
    a: "Nej. Garage fungerar i webbläsaren, på verkstadens dator eller i mobilen. Uppgifterna sparas i molnet, så du når dem från alla enheter.",
  },
  {
    q: "Hur ser kunden sin bil?",
    a: "Du delar en kod på 6 tecken. Med den loggar kunden in i mobilen, följer statusen, ser inspektionen med foton, godkänner offerter och sparar sina fakturor. Utan registrering.",
  },
  {
    q: "Kan jag använda mitt eget varumärke?",
    a: "Ja. Du kan anpassa verkstadens logotyp och accentfärg så att kundvyn och din publika sida speglar ditt varumärke.",
  },
  {
    q: "Kan jag ta emot bokningar online?",
    a: "Ja. På din publika sida kan kunderna boka tid; bokningen hamnar direkt i verkstadens kalender med en avisering.",
  },
  {
    q: "Kan jag hantera flera verkstäder?",
    a: "Ja, med rätt plan. Plattformen stöder flera verkstäder och valutor från en central panel.",
  },
  {
    q: "Var sparas mina uppgifter?",
    a: "I en molndatabas i Stockholm. Varje verkstad ser bara sina egna uppgifter, och du loggar in med ett personligt konto. Kortbetalningar hanteras av Stripe; vi sparar inga kortnummer.",
  },
];

/* -------------------------------------------------------------------------- */

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-background-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}

function Landing() {
  return (
    <MarketingLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-14 lg:grid-cols-2 lg:pt-20">
          <Reveal>
            <SectionLabel>Program för bilverkstäder</SectionLabel>
            <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Ordning i verkstaden.
              <br />
              Kunden uppdaterad.
            </h1>
            <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
              Garage samlar arbetsordrar, digital inspektion, offerter med godkännande,
              onlinebokning och fakturering. Dina kunder följer sin bil i realtid med en kod.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/kontakt">
                  Boka demo <ArrowRight strokeWidth={1.5} />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/login">Logga in</Link>
              </Button>
            </div>
            <div className="mt-6 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" /> Ingen installation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" /> Kunden slipper registrera sig
              </span>
            </div>
          </Reveal>

          <Reveal delay={120} className="relative">
            <div className="relative">
              <KanbanMockup />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-y border-border bg-background-subtle">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <p className="text-center text-xs uppercase tracking-wide text-muted-foreground">
            Verkstäder som litar på Garage
          </p>
          <div className="mt-5 grid grid-cols-2 items-center gap-6 opacity-60 sm:grid-cols-3 lg:grid-cols-6">
            {TRUST.map((name) => (
              <div
                key={name}
                className="text-center text-sm font-semibold tracking-tight text-muted-foreground"
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem -> solution */}
      <section id="producto" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal className="max-w-2xl">
            <SectionLabel>Problemet</SectionLabel>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Verkstadens vardag, utan kaos
            </h2>
            <p className="mt-4 text-muted-foreground">
              Garage ersätter papper, samtal och lösa meddelanden med ett tydligt flöde som dina
              medarbetare och kunder förstår direkt.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PAINS.map((p, i) => (
              <Reveal as="article" key={p.title} delay={i * 100}>
                <div className="h-full rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-strong">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-foreground">
                    <p.icon strokeWidth={1.5} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{p.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* product visual */}
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-2">
            <Reveal>
              <InspectionCard />
            </Reveal>
            <Reveal delay={120}>
              <h3 className="text-2xl font-bold tracking-tight text-foreground">
                Inspektion som skapar förtroende
              </h3>
              <p className="mt-3 text-muted-foreground">
                Dokumentera varje punkt med ett tydligt trafikljus och foton. Kunden förstår vad som
                är bråttom och vad som kan vänta, och godkänner utan tvekan.
              </p>
              <ul className="mt-5 space-y-2.5">
                {[
                  "Trafikljus: OK, bör åtgärdas och kritiskt",
                  "Foton för varje kontrollpunkt",
                  "Synligt för kunden direkt",
                ].map((li) => (
                  <li key={li} className="flex items-center gap-2 text-sm text-foreground">
                    <Check className="h-4 w-4 text-success" /> {li}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="funktioner" className="scroll-mt-20 border-y border-border bg-background-subtle">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal className="max-w-2xl">
            <SectionLabel>Funktioner</SectionLabel>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Allt verkstaden behöver
            </h2>
            <p className="mt-4 text-muted-foreground">
              Ett komplett system, från första kontakten till utlämning och uppföljning.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Reveal as="article" key={f.title} delay={(i % 4) * 80}>
                <div className="h-full rounded-2xl border border-border bg-card p-6 transition-transform hover:-translate-y-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-foreground">
                    <f.icon strokeWidth={1.5} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How it works — dark band */}
      <section id="sa-fungerar-det" className="scroll-mt-20 bg-foreground text-background">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal className="max-w-2xl">
            <span className="inline-flex items-center rounded-md border border-background/20 px-3 py-1 text-xs font-medium text-background/70">
              Så fungerar det
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              Fyra steg, från mottagning till betalning
            </h2>
            <p className="mt-4 text-background/70">
              Ett enkelt flöde som dina medarbetare lär sig på några minuter och som kunderna följer
              utan ansträngning.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-10 [&_*]:!border-background/15">
            <div className="rounded-3xl bg-background/[0.03] p-1">
              <FlowDiagram className="[&_.bg-card]:bg-background/5 [&_.text-foreground]:text-background [&_.text-muted-foreground]:text-background/60" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Audiences */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal className="max-w-2xl">
          <SectionLabel>För vem</SectionLabel>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Ett verktyg, tre vyer
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {AUDIENCES.map((a, i) => (
            <Reveal key={a.title} delay={i * 100}>
              <div className="h-full rounded-2xl border border-border bg-card p-6">
                <h3 className="text-lg font-semibold text-foreground">{a.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="priser" className="scroll-mt-20 border-y border-border bg-background-subtle">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Reveal className="mx-auto max-w-2xl text-center">
            <SectionLabel>Priser</SectionLabel>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Tydliga planer, inga överraskningar
            </h2>
            <p className="mt-4 text-muted-foreground">
              Välj plan efter verkstadens storlek. Byt när du behöver.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PLANS.map((plan, i) => (
              <Reveal key={plan.name} delay={i * 100}>
                <div
                  className={cn(
                    "relative flex h-full flex-col rounded-2xl border bg-card p-6",
                    plan.featured
                      ? "border-primary shadow-xl shadow-primary/10 lg:-translate-y-2"
                      : "border-border",
                  )}
                >
                  {plan.featured && (
                    <span className="absolute -top-3 left-6 inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                      Rekommenderas
                    </span>
                  )}
                  <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.blurb}</p>
                  <div className="mt-5 flex items-end gap-1">
                    <span className="text-4xl font-bold tracking-tight text-foreground">
                      {plan.price} kr
                    </span>
                    <span className="pb-1 text-sm text-muted-foreground">/ mån</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {plan.limits.map((l) => (
                      <li key={l} className="flex items-center gap-2 text-sm text-foreground">
                        <Check className="h-4 w-4 shrink-0 text-success" /> {l}
                      </li>
                    ))}
                  </ul>
                  <Button asChild className="mt-6" variant={plan.featured ? "default" : "outline"}>
                    <Link to="/kontakt">Boka demo</Link>
                  </Button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal className="max-w-2xl">
          <SectionLabel>Omdömen</SectionLabel>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Verkstäder som redan arbetar smartare
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100}>
              <figure className="flex h-full flex-col rounded-2xl border border-border bg-card p-6">
                <div className="flex gap-0.5 text-foreground">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className="h-4 w-4 fill-current" strokeWidth={0} />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-sm text-foreground">“{t.quote}”</blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="font-semibold text-foreground">{t.name}</span>
                  <span className="block text-muted-foreground">{t.role}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-border bg-background-subtle">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <Reveal className="text-center">
            <SectionLabel>Vanliga frågor</SectionLabel>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Vi svarar på dina frågor
            </h2>
          </Reveal>
          <Reveal delay={120} className="mt-10">
            <Accordion type="single" collapsible className="w-full">
              {FAQ.map((item, i) => (
                <AccordionItem key={i} value={`item-${i}`}>
                  <AccordionTrigger className="text-base">{item.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Reveal>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-foreground text-background">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <Reveal>
            <Clock className="mx-auto h-8 w-8 text-background/70" strokeWidth={1.5} />
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
              Få ordning i verkstaden redan den här veckan
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-background/70">
              Boka en demo och se hur Garage ger färre samtal, snabbare utlämningar och nöjdare
              kunder.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" variant="secondary">
                <Link to="/kontakt">
                  Boka demo <ArrowRight strokeWidth={1.5} />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
              >
                <Link to="/login">Logga in</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </MarketingLayout>
  );
}
