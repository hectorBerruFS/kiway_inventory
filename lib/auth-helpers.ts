import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ROLES } from "@/lib/db/schema";

/**
 * Verifica que exista una sesión activa de usuario.
 *
 * @remarks
 * Si el usuario no está autenticado, interrumpe la ejecución y redirige a `/login`.
 * Diseñado para usarse en Server Components, Server Actions y Route Handlers de Next.js.
 *
 * @returns Promesa que resuelve en el objeto de sesión válido con los datos del usuario.
 */
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

/**
 * Verifica que el usuario autenticado posea un nivel de rol igual o superior al requerido.
 *
 * @remarks
 * Evalúa la jerarquía numérica de roles definida en `ROLES`.
 * Si no hay sesión, redirige a `/login`. Si el rol es insuficiente, redirige a `/dashboard`.
 *
 * @param minRole - Nivel numérico mínimo de acceso requerido (ej. `ROLES.SUPERVISOR` o `ROLES.ADMIN`).
 * @returns Promesa que resuelve en la sesión del usuario autorizado.
 */
export async function requireRole(minRole: number) {
  const session = await requireAuth();
  if (session.user.role < minRole) {
    redirect("/dashboard");
  }
  return session;
}

/**
 * Atajo para restringir el acceso exclusivamente a usuarios con rol de Administrador (`ROLES.ADMIN`).
 *
 * @returns Promesa que resuelve en la sesión del administrador autenticado.
 */
export async function requireAdmin() {
  return requireRole(ROLES.ADMIN);
}

/**
 * Atajo para restringir el acceso a usuarios con rol de Supervisor (`ROLES.SUPERVISOR`) o superior.
 *
 * @returns Promesa que resuelve en la sesión del supervisor o administrador autenticado.
 */
export async function requireSupervisor() {
  return requireRole(ROLES.SUPERVISOR);
}
