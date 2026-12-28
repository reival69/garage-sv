import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/marketing/LegalPage";

export const Route = createFileRoute("/integritet")({
  head: () => ({
    meta: [
      { title: "Integritetspolicy · Garage" },
      {
        name: "description",
        content: "Hur Garage behandlar och skyddar personuppgifter. Exempelmall.",
      },
      { property: "og:title", content: "Integritetspolicy · Garage" },
      {
        property: "og:description",
        content: "Hur Garage behandlar och skyddar personuppgifter. Exempelmall.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Integritetspolicy"
      updated="28 december 2026"
      intro="Vi värnar om din integritet. Det här dokumentet förklarar i allmänna drag vilka uppgifter som behandlas när du använder Garage och i vilket syfte."
      sections={[
        {
          heading: "Personuppgiftsansvarig",
          body: (
            <p>
              Garage är personuppgiftsansvarig för de uppgifter som lämnas via webbplatsen och
              programmet. Du kan när som helst kontakta oss via kontaktsidan.
            </p>
          ),
        },
        {
          heading: "Uppgifter vi samlar in",
          body: (
            <p>
              Identitets- och kontaktuppgifter (namn, e-post, verkstad), uppgifter om hur tjänsten
              används och, i förekommande fall, den information om verkstadens kunder, fordon och
              arbetsordrar som krävs för att tillhandahålla tjänsten, inklusive foton och
              underskrifter.
            </p>
          ),
        },
        {
          heading: "Var uppgifterna lagras",
          body: (
            <p>
              Uppgifterna, inklusive foton, underskrifter och uppladdade dokument, sparas hos
              Supabase i Stockholm. Webbplatsen drivs av Vercel. Abonnemangsbetalningar hanteras av
              Stripe, som får verkstadens namn och e-postadress; kortuppgifter lämnas direkt till
              Stripe och sparas inte av oss. Webbplatsens typsnitt hämtas från Google Fonts, vilket
              innebär att Google får din IP-adress.
            </p>
          ),
        },
        {
          heading: "Ändamål",
          body: (
            <p>
              Vi behandlar uppgifterna för att tillhandahålla och förbättra tjänsten, hantera
              relationen med verkstäderna och deras kunder samt besvara frågor och supportärenden.
            </p>
          ),
        },
        {
          heading: "Rättslig grund",
          body: (
            <p>
              Fullgörande av avtal, användarens samtycke och vårt berättigade intresse av att
              förbättra tjänsten, beroende på vad som är tillämpligt i det enskilda fallet.
            </p>
          ),
        },
        {
          heading: "Lagringstid",
          body: (
            <p>
              Vi sparar uppgifterna så länge det behövs för det ändamål de samlades in för och för
              att uppfylla tillämpliga rättsliga skyldigheter.
            </p>
          ),
        },
        {
          heading: "Dina rättigheter",
          body: (
            <p>
              Du kan utöva din rätt till tillgång, rättelse, radering, invändning, begränsning och
              dataportabilitet genom att kontakta oss via kontaktsidan.
            </p>
          ),
        },
      ]}
    />
  );
}
