/**
 * @fileoverview Esquema de base de datos PostgreSQL definido con Drizzle ORM para Kiway.
 * Incluye enumeraciones de estado, tablas relacionales, tipos inferidos (`$inferSelect`)
 * y constantes de jerarquía de roles del sistema.
 */

import {
  pgTable,
  uuid,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";

/** Estados posibles del ciclo de vida de una orden de pedido. */
export const orderStatusEnum = pgEnum("order_status", [
  "draft",
  "sent",
  "approved",
  "rejected",
  "cancelled",
]);

/** Estados posibles del ciclo de vida de una autorización adicional. */
export const authorizationStatusEnum = pgEnum("authorization_status", [
  "pending",
  "authorized",
  "used",
  "rejected",
]);

/** Usuarios del sistema (Staff, Supervisores, Administradores y Superadmins). */
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: integer("role").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Catálogo de productos disponibles con control de stock y precios. */
export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  sku: varchar("sku", { length: 100 }),
  brand: varchar("brand", { length: 255 }).notNull(),
  category: varchar("category", { length: 255 }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  stock: integer("stock").notNull().default(0),
  imageUrl: varchar("image_url", { length: 500 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Empresas/clientes asignados a un supervisor con un presupuesto mensual definido. */
export const companies = pgTable("companies", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  monthlyBudget: numeric("monthly_budget", { precision: 10, scale: 2 }).notNull(),
  supervisorId: uuid("supervisor_id")
    .references(() => users.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Órdenes de pedido realizadas por supervisores para una empresa en un mes (`intendedMonth`, formato `YYYY-MM`). */
export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  supervisorId: uuid("supervisor_id")
    .references(() => users.id)
    .notNull(),
  status: orderStatusEnum("status").notNull().default("draft"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull().default("0"),
  intendedMonth: varchar("intended_month", { length: 7 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Ítems de cada orden. Almacenan snapshots (`nameSnapshot`, `brandSnapshot`, `priceSnapshot`)
 * para preservar los datos históricos aunque el producto se modifique luego en el catálogo.
 * Se eliminan en cascada si se borra la orden.
 */
export const orderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .references(() => orders.id, { onDelete: "cascade" })
    .notNull(),
  productId: uuid("product_id")
    .references(() => products.id)
    .notNull(),
  nameSnapshot: varchar("name_snapshot", { length: 255 }).notNull(),
  brandSnapshot: varchar("brand_snapshot", { length: 255 }).notNull(),
  priceSnapshot: numeric("price_snapshot", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(1),
});

/**
 * Remitos internos emitidos (relación 1:1 con `orders`) con numeración correlativa autogenerada.
 * Impide eliminar una orden (`onDelete: "restrict"`) si ya tiene un remito asociado.
 */
export const remitos = pgTable("remitos", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .references(() => orders.id, { onDelete: "restrict" })
    .notNull()
    .unique(),
  internalNumber: integer("internal_number").generatedAlwaysAsIdentity(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/** Autorizaciones excepcionales aprobadas por un administrador para habilitar pedidos extra en un mes (`YYYY-MM`). */
export const extraOrderAuthorizations = pgTable("extra_order_authorizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id")
    .references(() => companies.id)
    .notNull(),
  supervisorId: uuid("supervisor_id")
    .references(() => users.id)
    .notNull(),
  adminId: uuid("admin_id")
    .references(() => users.id),
  month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
  reason: varchar("reason", { length: 500 }).notNull(),
  status: authorizationStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Tipos inferidos de selección para consultas con Drizzle ORM
export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Remito = typeof remitos.$inferSelect;
export type ExtraOrderAuthorization = typeof extraOrderAuthorizations.$inferSelect;

/** Niveles numéricos de permisos ordenados jerárquicamente de menor a mayor privilegio. */
export const ROLES = {
  STAFF: 0,
  SUPERVISOR: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
} as const;

/** Etiquetas legibles asociadas a cada nivel numérico de `ROLES`. */
export const ROLE_LABELS: Record<number, string> = {
  [ROLES.STAFF]: "Staff",
  [ROLES.SUPERVISOR]: "Supervisor",
  [ROLES.ADMIN]: "Administrador",
  [ROLES.SUPERADMIN]: "Superadmin",
};
