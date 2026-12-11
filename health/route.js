import { NextResponse } from 'next/server';
import { getSql, ensureProductsTable } from '../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sql = getSql();
    await ensureProductsTable(sql);
    const result = await sql`SELECT 1 AS database_connected`;
    return NextResponse.json({ status: 'ok', database: 'connected', checkedAt: new Date().toISOString(), result: result[0] });
  } catch (error) {
    return NextResponse.json({ status: 'error', database: 'disconnected', message: error.message }, { status: 500 });
  }
}
