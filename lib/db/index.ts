/**
 * @fileoverview Configura y exporta la instancia global de Drizzle ORM conectada a PostgreSQL
 * mediante el driver `postgres` (`postgres.js`).
 *
 * @remarks
 * - **Optimización Serverless / Alwaysdata:** Redirige automáticamente al puerto `5433` (connection pooler)
 *   cuando el host pertenece a `.alwaysdata.net` y desactiva `prepare` para compatibilidad con PgBouncer/Transaction pooling.
 * - **Control de conexiones:** Limita a `max: 1` conexión por instancia y recicla conexiones inactivas (`idle_timeout: 5`)
 *   para evitar errores de `too many connections` en funciones serverless o recargas en desarrollo.
 */


import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;

function getRuntimeConnectionString(value: string) {
  const url = new URL(value);
  if (url.hostname.endsWith(".alwaysdata.net")) {
    url.port = "5433";
  }
  return url.toString();
}

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

const client =
  globalForDb.conn ??
  postgres(getRuntimeConnectionString(connectionString), {
    prepare: false,
    max: 1,
    idle_timeout: 5,       // Cierra conexiones idle a los 5 segundos
    max_lifetime: 60 * 5,  // Recicla la conexión cada 5 minutos
    connect_timeout: 10,
  });

globalForDb.conn = client;

export const db = drizzle(client, { schema });
