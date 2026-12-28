import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/marketing/LegalPage";

export const Route = createFileRoute("/cookies")({
  head: () => ({
    meta: [
      { title: "Cookiepolicy · Garage" },
      {
        name: "description",
        content: "Information om hur Garage använder cookies. Exempelmall.",
      },
      { property: "og:title", content: "Cookiepolicy · Garage" },
      {
        property: "og:description",
        content: "Information om hur Garage använder cookies. Exempelmall.",
      },
    ],
  }),
  component: CookiesPage,
});

function CookiesPage() {
  return (
    <LegalPage
      title="Cookiepolicy"
      updated="31 maj 2026"
      intro="Den här policyn förklarar i allmänna drag vad cookies är och hur de används i Garage."
      sections={[
        {
          heading: "Vad är cookies?",
          body: (
            <p>
              Cookies är små filer som en webbplats sparar på din enhet för att komma ihåg
              information om ditt besök och förbättra din upplevelse.
            </p>
          ),
        },
        {
          heading: "Cookies vi använder",
          body: (
            <p>
              Tekniska cookies som är nödvändiga för att tjänsten ska fungera och, i förekommande
              fall, analyscookies för att förstå hur webbplatsen används i stort.
            </p>
          ),
        },
        {
          heading: "Lokal lagring",
          body: (
            <p>
              Den här demon av Garage sparar uppgifter i webbläsarens lokala lagring för att
              simulera programmet. Informationen lämnar inte din enhet.
            </p>
          ),
        },
        {
          heading: "Hantera cookies",
          body: (
            <p>
              Du kan ställa in webbläsaren så att den blockerar eller raderar cookies. Tänk på att
              vissa funktioner då kanske inte fungerar.
            </p>
          ),
        },
        {
          heading: "Uppdateringar",
          body: (
            <p>
              Vi kan uppdatera policyn när vårt sätt att använda cookies ändras. Den gällande
              versionen anger alltid när den senast uppdaterades.
            </p>
          ),
        },
      ]}
    />
  );
}
