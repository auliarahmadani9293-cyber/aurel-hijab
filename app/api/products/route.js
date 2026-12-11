import { NextResponse } from 'next/server';
import { getSql, ensureProductsTable } from '../../../lib/db';
import { isAdmin } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

// MENAMPILKAN PRODUK
export async function GET() {
  try {
    const sql = getSql();
    await ensureProductsTable(sql);

    const products = await sql`
      SELECT id, name, price, description, image_url, created_at
      FROM products
      ORDER BY created_at DESC, id DESC
    `;

    return NextResponse.json({ products });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Gagal mengambil produk.' },
      { status: 500 }
    );
  }
}

// MENAMBAHKAN PRODUK
export async function POST(request) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Silakan login sebagai admin.' },
        { status: 401 }
      );
    }
    const body = await request.json();

    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const imageUrl = String(body.image_url || '').trim();
    const price = Number(body.price);

    if (!name || name.length > 120) {
      return NextResponse.json(
        { error: 'Nama produk wajib diisi (maksimal 120 karakter).' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(price) || price < 0) {
      return NextResponse.json(
        { error: 'Harga tidak valid.' },
        { status: 400 }
      );
    }

    if (description.length > 500 || imageUrl.length > 2048) {
      return NextResponse.json(
        { error: 'Deskripsi atau URL gambar terlalu panjang.' },
        { status: 400 }
      );
    }

    const sql = getSql();
    await ensureProductsTable(sql);

    const [product] = await sql`
      INSERT INTO products (name, price, description, image_url)
      VALUES (${name}, ${price}, ${description}, ${imageUrl || null})
      RETURNING id, name, price, description, image_url, created_at
    `;

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Produk gagal ditambahkan.' },
      { status: 500 }
    );
  }
}

// MENGEDIT PRODUK
export async function PATCH(request) {
  try {
     if (!isAdmin(request)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Silakan login sebagai admin.' },
        { status: 401 }
      );
    }
    const body = await request.json();

    const id = Number(body.id);
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const imageUrl = String(body.image_url || '').trim();
    const price = Number(body.price);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: 'ID produk tidak valid.' },
        { status: 400 }
      );
    }

    if (!name || name.length > 120) {
      return NextResponse.json(
        { error: 'Nama produk wajib diisi.' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(price) || price < 0) {
      return NextResponse.json(
        { error: 'Harga tidak valid.' },
        { status: 400 }
      );
    }

    if (description.length > 500 || imageUrl.length > 2048) {
      return NextResponse.json(
        { error: 'Deskripsi atau URL gambar terlalu panjang.' },
        { status: 400 }
      );
    }

    const sql = getSql();
    await ensureProductsTable(sql);

    const [product] = await sql`
      UPDATE products
      SET
        name = ${name},
        price = ${price},
        description = ${description},
        image_url = ${imageUrl || null}
      WHERE id = ${id}
      RETURNING id, name, price, description, image_url, created_at
    `;

    if (!product) {
      return NextResponse.json(
        { error: 'Produk tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ product });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Produk gagal diperbarui.' },
      { status: 500 }
    );
  }
}

// MENGHAPUS PRODUK
export async function DELETE(request) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Silakan login sebagai admin.' },
        { status: 401 }
      );
    }
    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: 'ID produk tidak valid.' },
        { status: 400 }
      );
    }

    const sql = getSql();
    await ensureProductsTable(sql);

    const [product] = await sql`
      DELETE FROM products
      WHERE id = ${id}
      RETURNING id, name, image_url
    `;

    if (!product) {
      return NextResponse.json(
        { error: 'Produk tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Produk berhasil dihapus.',
      product
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Produk gagal dihapus.' },
      { status: 500 }
    );
  }
}
