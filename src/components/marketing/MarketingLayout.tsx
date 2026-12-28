import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ANCHORS = [
  { label: "Produkt", href: "/#producto" },
  { label: "Funktioner", href: "/#funktioner" },
  { label: "Priser", href: "/#priser" },
  { label: "Resurser", href: "/resurser" },
];

function MarketingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors",
        scrolled
          ? "border-border bg-background/80 backdrop-blur-md"
          : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link to="/" className="shrink-0">
          <Logo className="text-lg" />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {NAV_ANCHORS.map((item) =>
            item.href.startsWith("/#") ? (
              <a
                key={item.label}
                href={item.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button asChild size="sm" variant="ghost">
            <Link to="/login">Logga in</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/kontakt">Boka demo</Link>
          </Button>
        </div>

        <button
          className="inline-flex items-center justify-center rounded-md p-2 text-foreground md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Öppna menyn"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-4">
            {NAV_ANCHORS.map((item) =>
              item.href.startsWith("/#") ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-2 text-sm text-foreground hover:bg-accent"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-2 text-sm text-foreground hover:bg-accent"
                >
                  {item.label}
                </Link>
              ),
            )}
            <div className="mt-2 flex flex-col gap-2">
              <Button asChild variant="outline" onClick={() => setOpen(false)}>
                <Link to="/login">Logga in</Link>
              </Button>
              <Button asChild onClick={() => setOpen(false)}>
                <Link to="/kontakt">Boka demo</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

const FOOTER_COLS: Array<{
  title: string;
  links: Array<{ label: string; href: string; ext?: boolean }>;
}> = [
  {
    title: "Produkt",
    links: [
      { label: "Funktioner", href: "/#funktioner" },
      { label: "Priser", href: "/#priser" },
      { label: "Så fungerar det", href: "/#sa-fungerar-det" },
      { label: "Boka demo", href: "/kontakt" },
    ],
  },
  {
    title: "Resurser",
    links: [
      { label: "Hjälpcenter", href: "/resurser" },
      { label: "Dokumentation", href: "/resurser" },
      { label: "Blogg", href: "/resurser" },
      { label: "Kontakt", href: "/kontakt" },
    ],
  },
  {
    title: "Juridiskt",
    links: [
      { label: "Integritet", href: "/integritet" },
      { label: "Villkor", href: "/villkor" },
      { label: "Cookies", href: "/cookies" },
    ],
  },
];

function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo className="text-lg" />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Programmet som skapar ordning i verkstaden och håller kunderna uppdaterade i realtid.
            </p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-foreground">{col.title}</h4>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("/#") ? (
                      <a
                        href={l.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link
                        to={l.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Garage. Alla rättigheter förbehållna.</span>
          <span>Skapat för verkstäder. Lokal och simulerad demo.</span>
          <a
            href="https://talleo.es"
            hrefLang="es"
            lang="es"
            className="transition-colors hover:text-foreground"
          >
            Español
          </a>
        </div>
      </div>
    </footer>
  );
}

export function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />
      <main>{children}</main>
      <MarketingFooter />
    </div>
  );
}
