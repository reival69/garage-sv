import { useEffect } from "react";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Calendar,
  Users,
  Car,
  ClipboardList,
  FileText,
  Receipt,
  Wrench,
  Boxes,
  BookOpen,
  MessageSquare,
  Bot,
  BellRing,
  Star,
  UsersRound,
  Settings,
  CreditCard,
  MoreHorizontal,
  Home,
} from "lucide-react";
import { AccountMenu } from "@/components/AccountMenu";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/app/NotificationBell";
import { useAuth } from "@/lib/auth/AuthContext";
import { billingState } from "@/lib/billing";
import { can, moduleForPath, isModuleEnabled } from "@/lib/permissions";
import { evaluateReminders } from "@/lib/reminders";
import { evaluateDocumentExpiries } from "@/lib/documents";
import { evaluateLowStock } from "@/lib/stock";
import { unreadMessagesCount } from "@/lib/inbox";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app")({
  component: AppLayout,
});

const NAV = [
  { to: "/app", label: "Start", icon: LayoutDashboard, exact: true, module: "dashboard" },
  { to: "/app/bokningar", label: "Bokningar", icon: Calendar, exact: false, module: "citas" },
  { to: "/app/kunder", label: "Kunder", icon: Users, exact: false, module: "clientes" },
  { to: "/app/fordon", label: "Fordon", icon: Car, exact: false, module: "vehiculos" },
  {
    to: "/app/arbetsordrar",
    label: "Arbetsordrar",
    icon: ClipboardList,
    exact: false,
    module: "ordenes",
  },
  { to: "/app/offerter", label: "Offerter", icon: FileText, exact: false, module: "presupuestos" },
  {
    to: "/app/fakturering",
    label: "Fakturering",
    icon: Receipt,
    exact: false,
    module: "facturacion",
  },
  { to: "/app/katalog", label: "Tjänster", icon: Wrench, exact: false, module: "servicios" },
  { to: "/app/lager", label: "Lager", icon: Boxes, exact: false, module: "stock" },
  { to: "/app/bibliotek", label: "Bibliotek", icon: BookOpen, exact: false, module: "biblioteca" },
  {
    to: "/app/meddelanden",
    label: "Meddelanden",
    icon: MessageSquare,
    exact: false,
    module: "mensajes",
  },
  { to: "/app/agenter", label: "Agenter", icon: Bot, exact: false, module: "agentes" },
  {
    to: "/app/paminnelser",
    label: "Påminnelser",
    icon: BellRing,
    exact: false,
    module: "recordatorios",
  },
  { to: "/app/omdomen", label: "Omdömen", icon: Star, exact: false, module: "resenas" },
  { to: "/app/personal", label: "Personal", icon: UsersRound, exact: false, module: "equipo" },
  {
    to: "/app/installningar",
    label: "Inställningar",
    icon: Settings,
    exact: false,
    module: "configuracion",
  },
] as const;

// Mobile bottom bar: key shortcuts only.
const BOTTOM = [
  { to: "/app", label: "Start", icon: Home, exact: true, module: "dashboard" },
  {
    to: "/app/arbetsordrar",
    label: "Arbetsordrar",
    icon: ClipboardList,
    exact: false,
    module: "ordenes",
  },
  { to: "/app/bokningar", label: "Bokningar", icon: Calendar, exact: false, module: "citas" },
  { to: "/app/kunder", label: "Kunder", icon: Users, exact: false, module: "clientes" },
  {
    to: "/app/installningar",
    label: "Mer",
    icon: MoreHorizontal,
    exact: false,
    module: "configuracion",
  },
] as const;

function AppLayout() {
  const { ready, user, tenant, impersonating } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Session guard: redirect to /login when there is no active session/tenant
  // (covers a full page reload landing directly on /app/*).
  useEffect(() => {
    if (ready && (!user || !tenant)) {
      navigate({ to: "/login" });
    }
  }, [ready, user, tenant, navigate]);

  // Permission + module guard: redirect to the dashboard if the role can't
  // access this module OR the shop has the (optional) module disabled.
  // Owner/superadmin are never restricted by role, but module toggles still
  // apply (the dashboard itself is core, so they always have a home).
  useEffect(() => {
    if (!ready || !user || !tenant) return;
    const mod = moduleForPath(pathname);
    if (mod && (!can(user.role, mod) || !isModuleEnabled(tenant, mod))) {
      navigate({ to: "/app" });
    }
  }, [ready, user, tenant, pathname, navigate]);

  // Trial ended or payment failed: only the subscription screen is open
  // (the superadmin, also in support mode, can always look around)
  const bill = tenant ? billingState(tenant) : null;
  const blocked =
    !!user && user.role !== "superadmin" && !impersonating && bill?.kind === "blocked";
  useEffect(() => {
    if (ready && blocked && pathname !== "/app/abonnemang") {
      navigate({ to: "/app/abonnemang" });
    }
  }, [ready, blocked, pathname, navigate]);

  // Maintenance sweeps on shop load: only run for modules that are enabled, so
  // a disabled module never generates fresh notifications.
  useEffect(() => {
    if (!ready || !tenant || blocked) return;
    if (isModuleEnabled(tenant, "recordatorios")) {
      evaluateReminders(tenant.id);
      evaluateDocumentExpiries(tenant.id);
    }
    if (isModuleEnabled(tenant, "stock")) {
      evaluateLowStock(tenant.id);
    }
  }, [ready, tenant, blocked]);

  if (!ready) {
    return <div className="flex min-h-screen items-center justify-center bg-background" />;
  }
  if (!user || !tenant) return null;

  // A module shows in the nav if the role can access it AND the shop has it
  // enabled (optional modules can be turned off in Configuración).
  const navItems = blocked
    ? []
    : NAV.filter((item) => can(user.role, item.module) && isModuleEnabled(tenant, item.module));
  const bottomItems = blocked
    ? []
    : BOTTOM.filter((item) => can(user.role, item.module) && isModuleEnabled(tenant, item.module));
  const showSubscription = user.role === "owner" || blocked;

  // Unread customer messages badge (recomputed on every navigation).
  const unreadMessages = unreadMessagesCount(tenant.id);

  const accentStyle = tenant
    ? ({ ["--talleo-accent" as string]: tenant.accentColor } as React.CSSProperties)
    : undefined;

  return (
    <div className="flex min-h-screen bg-background" style={accentStyle}>
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <div className="flex items-start justify-between px-5 py-5">
          <div className="min-w-0">
            <Logo className="text-base" logoUrl={tenant.logoUrl} />
            {tenant && <p className="mt-1 truncate text-xs text-muted-foreground">{tenant.name}</p>}
          </div>
          <NotificationBell variant="popover" />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {navItems.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-sidebar-accent text-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                )}
              >
                <item.icon strokeWidth={1.5} className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {item.module === "mensajes" && unreadMessages > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium leading-none text-primary-foreground">
                    {unreadMessages > 9 ? "9+" : unreadMessages}
                  </span>
                )}
              </Link>
            );
          })}
          {showSubscription && (
            <Link
              to="/app/abonnemang"
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname.startsWith("/app/abonnemang")
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
              )}
            >
              <CreditCard strokeWidth={1.5} className="h-4 w-4" />
              <span className="flex-1">Abonnemang</span>
            </Link>
          )}
        </nav>
        <div className="border-t border-border p-3">
          <AccountMenu />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden">
          <Logo className="text-base" logoUrl={tenant.logoUrl} />
          <div className="flex items-center gap-2">
            {tenant && (
              <span className="max-w-[40vw] truncate text-xs text-muted-foreground">
                {tenant.name}
              </span>
            )}
            <NotificationBell variant="sheet" />
            <AccountMenu variant="icon" />
          </div>
        </header>

        {bill?.kind === "trial" &&
          user.role === "owner" &&
          !pathname.startsWith("/app/abonnemang") && (
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-border bg-sidebar px-4 py-2 text-xs text-foreground">
              <span>
                Gratis provperiod:{" "}
                {bill.daysLeft === 1 ? "1 dag kvar" : `${bill.daysLeft} dagar kvar`}.
              </span>
              <Link to="/app/abonnemang" className="font-semibold underline">
                Välj plan
              </Link>
            </div>
          )}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card md:hidden">
          {bottomItems.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon strokeWidth={1.5} className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
