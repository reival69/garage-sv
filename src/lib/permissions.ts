// Garage — role-based permissions for the Taller (shop) views.
// Golden rule: the owner always has full access and is never restricted, so a
// teacher can never get locked out during a class demo.

import type { Role, Tenant } from "@/types";

export type AppModule =
  | "dashboard"
  | "citas"
  | "clientes"
  | "vehiculos"
  | "ordenes"
  | "presupuestos"
  | "facturacion"
  | "servicios"
  | "stock"
  | "mensajes"
  | "agentes"
  | "recordatorios"
  | "resenas"
  | "equipo"
  | "configuracion"
  | "biblioteca";

// Modules each role can access. "all" = unrestricted (owner / superadmin).
const ACCESS: Record<Role, AppModule[] | "all"> = {
  superadmin: "all",
  owner: "all",
  staff: [
    "dashboard",
    "citas",
    "clientes",
    "vehiculos",
    "ordenes",
    "presupuestos",
    "facturacion",
    "servicios",
    "stock",
    "mensajes",
    "agentes",
    "recordatorios",
    "resenas",
    "biblioteca",
  ],
  mechanic: [
    "dashboard",
    "ordenes",
    "citas",
    "clientes",
    "vehiculos",
    "recordatorios",
    "biblioteca",
  ],
};

// Modules a role can see but only read (no create/edit/delete).
const READ_ONLY: Partial<Record<Role, AppModule[]>> = {
  mechanic: ["citas", "clientes", "vehiculos", "recordatorios"],
};

/** Can this role access (open) the given module at all? */
export function can(role: Role, module: AppModule): boolean {
  const access = ACCESS[role];
  if (access === "all") return true;
  return access.includes(module);
}

/** Can this role edit (write) within the given module? */
export function canEdit(role: Role, module: AppModule): boolean {
  if (!can(role, module)) return false;
  const ro = READ_ONLY[role];
  return !(ro?.includes(module) ?? false);
}

// ----------------------------------------------------------------------------
// Per-shop module toggles. The owner can turn optional modules on/off from
// Configuración. Core modules are always active and never toggleable.
// `reserva_online` is not an /app route — it gates the public booking wizard
// on /t/:slug — but it lives here so all module keys stay in one place.
// ----------------------------------------------------------------------------

export type ToggleableModule =
  "stock" | "mensajes" | "agentes" | "recordatorios" | "resenas" | "biblioteca" | "reserva_online";

/** Optional modules the owner can enable/disable per shop. */
export const TOGGLEABLE_MODULES: ToggleableModule[] = [
  "stock",
  "mensajes",
  "agentes",
  "recordatorios",
  "resenas",
  "biblioteca",
  "reserva_online",
];

/** Core modules — always active, shown as informative (no switch). */
export const CORE_MODULES = [
  "dashboard",
  "ordenes",
  "clientes",
  "vehiculos",
  "citas",
  "presupuestos",
  "facturacion",
  "servicios",
  "configuracion",
  "equipo",
] as const;

const TOGGLEABLE_SET = new Set<string>(TOGGLEABLE_MODULES);

/**
 * Is a module enabled for this shop?
 * - Core modules → always true.
 * - Optional modules → tenant.enabledModules[key] ?? true (default on).
 */
export function isModuleEnabled(
  tenant: Pick<Tenant, "enabledModules"> | null | undefined,
  moduleKey: string,
): boolean {
  if (!TOGGLEABLE_SET.has(moduleKey)) return true;
  // Agentes depends on Mensajes: if the inbox is off, agents are off too.
  if (moduleKey === "agentes" && (tenant?.enabledModules?.mensajes ?? true) === false) {
    return false;
  }
  return tenant?.enabledModules?.[moduleKey] ?? true;
}

/** Map a /app/* pathname to its module (for the route guard). */
export function moduleForPath(pathname: string): AppModule | null {
  const p = pathname.replace(/\/+$/, "");
  if (p === "/app") return "dashboard";
  if (p.startsWith("/app/bokningar")) return "citas";
  if (p.startsWith("/app/kunder")) return "clientes";
  if (p.startsWith("/app/fordon")) return "vehiculos";
  if (p.startsWith("/app/arbetsordrar")) return "ordenes";
  if (p.startsWith("/app/offerter")) return "presupuestos";
  if (p.startsWith("/app/fakturering")) return "facturacion";
  if (p.startsWith("/app/katalog")) return "servicios";
  if (p.startsWith("/app/lager")) return "stock";
  if (p.startsWith("/app/meddelanden")) return "mensajes";
  if (p.startsWith("/app/agenter")) return "agentes";
  if (p.startsWith("/app/paminnelser")) return "recordatorios";
  if (p.startsWith("/app/omdomen")) return "resenas";
  if (p.startsWith("/app/bibliotek")) return "biblioteca";
  if (p.startsWith("/app/personal")) return "equipo";
  if (p.startsWith("/app/installningar")) return "configuracion";
  return null;
}
