import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/marketing/LegalPage";

export const Route = createFileRoute("/villkor")({
  head: () => ({
    meta: [
      { title: "Villkor · Garage" },
      {
        name: "description",
        content: "Allmänna villkor för användning av tjänsten Garage. Exempelmall.",
      },
      { property: "og:title", content: "Villkor · Garage" },
      {
        property: "og:description",
        content: "Allmänna villkor för användning av tjänsten Garage. Exempelmall.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Allmänna villkor"
      updated="31 maj 2026"
      intro="De här villkoren reglerar i allmänna drag tillgången till och användningen av tjänsten Garage."
      sections={[
        {
          heading: "Tjänsten",
          body: (
            <p>
              Garage är ett administrationsprogram för bilverkstäder för hantering av arbetsordrar,
              inspektioner, offerter, bokningar och kommunikation med kunderna.
            </p>
          ),
        },
        {
          heading: "Användning av tjänsten",
          body: (
            <p>
              Användaren förbinder sig att använda tjänsten på ett lagligt sätt, lämna korrekta
              uppgifter och inte vidta åtgärder som kan skada plattformens funktion.
            </p>
          ),
        },
        {
          heading: "Konton och åtkomst",
          body: (
            <p>
              Användaren ansvarar för att hålla sina inloggningsuppgifter hemliga och för den
              aktivitet som sker via kontot.
            </p>
          ),
        },
        {
          heading: "Planer och betalning",
          body: (
            <p>
              De valda planerna avgör användningsgränserna. Byte av plan träder i kraft enligt de
              villkor som gäller vid avtalstillfället.
            </p>
          ),
        },
        {
          heading: "Ansvar",
          body: (
            <p>
              Tjänsten tillhandahålls i befintligt skick. I den utsträckning lagen tillåter ansvarar
              vi inte för indirekta skador till följd av användningen av tjänsten.
            </p>
          ),
        },
        {
          heading: "Ändringar",
          body: (
            <p>
              Vi kan uppdatera villkoren för att återspegla ändringar i tjänsten eller i
              lagstiftningen. Vi publicerar den gällande versionen med uppdateringsdatum.
            </p>
          ),
        },
      ]}
    />
  );
}
