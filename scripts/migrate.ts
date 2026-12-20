import postgres from "postgres";
/**
 * Inicializa la estructura de PostgreSQL para usuarios, productos, empresas,
 * pedidos, sus ítems y remitos, incluyendo relaciones e índices.
 * Utiliza `DATABASE_URL` y evita recrear tablas y columnas existentes;
 * no sustituye un sistema de migraciones versionadas.
 */

const connectionString = process.env.DATABASE_URL!;
const sql = postgres(connectionString, { prepare: false });

async function migrate() {
  console.log("Running migration...");

  await sql`
    DO $$ BEGIN
      CREATE TYPE order_status AS ENUM ('draft', 'sent', 'approved', 'rejected', 'cancelled');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `;

  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true`;

  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      sku VARCHAR(100),
      brand VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL,
      price NUMERIC(10, 2) NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      image_url VARCHAR(500),
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `;

  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(100)`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 0`;

  await sql`
    CREATE TABLE IF NOT EXISTS companies (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      monthly_budget NUMERIC(10, 2) NOT NULL,
      supervisor_id UUID NOT NULL REFERENCES users(id),
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      company_id UUID NOT NULL REFERENCES companies(id),
      supervisor_id UUID NOT NULL REFERENCES users(id),
      status order_status NOT NULL DEFAULT 'draft',
      total NUMERIC(10, 2) NOT NULL DEFAULT 0,
      intended_month VARCHAR(7),
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS order_items (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id UUID NOT NULL REFERENCES products(id),
      name_snapshot VARCHAR(255) NOT NULL,
      brand_snapshot VARCHAR(255) NOT NULL,
      price_snapshot NUMERIC(10, 2) NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS remitos (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
      internal_number INTEGER GENERATED ALWAYS AS IDENTITY,
      created_at TIMESTAMP DEFAULT NOW() NOT NULL
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_remitos_number ON remitos(internal_number)
  `;

  console.log("Migration complete!");
  await sql.end();
}

migrate().catch(console.error);
