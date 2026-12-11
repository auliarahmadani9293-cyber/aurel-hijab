
import { neon } from '@neondatabase/serverless';

export function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL belum diatur. Tambahkan melalui Environment Variables di Vercel atau file .env.local.'
    );
  }

  return neon(process.env.DATABASE_URL);
}

export async function ensureProductsTable(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id BIGSERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      price INTEGER NOT NULL CHECK (price >= 0),
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE products
    ADD COLUMN IF NOT EXISTS image_url TEXT
  `;
}
