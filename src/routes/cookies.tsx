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
      updated="28 december 2026"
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
              Vi använder en nödvändig cookie, garage_session, som håller dig inloggad i upp till 30
              dagar. Den tas bort när du loggar ut. Vi använder inga analys- eller reklamcookies.
            </p>
          ),
        },
        {
          heading: "Betalning hos Stripe",
          body: (
            <p>
              När en verkstad betalar sitt abonnemang öppnas Stripes egen sida. Där gäller Stripes
              cookies och policy.
            </p>
          ),
        },
        {
          heading: "Hantera cookies",
          body: (
            <p>
              Du kan ställa in webbläsaren så att den blockerar eller raderar cookies. Om du
              blockerar den nödvändiga cookien går det inte att logga in.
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
