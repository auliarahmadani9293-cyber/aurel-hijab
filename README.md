# Aurel Hijab — Website UMKM untuk tugas Cloud Computing

Aplikasi katalog produk hijab menggunakan Next.js App Router dan PostgreSQL dari Neon (ditambahkan melalui Vercel Marketplace). Fitur: daftar produk dari database, form tambah produk, dan endpoint `/health` untuk mengecek koneksi database.

## 1. Jalankan di komputer

1. Install Node.js versi LTS.
2. Buka folder proyek di VS Code.
3. Jalankan `npm install`.
4. Buat file `.env.local` berdasarkan `.env.example`, lalu isi `DATABASE_URL` dari Neon.
5. Jalankan `npm run dev` dan buka `http://localhost:3000`.

Tabel `products` dibuat otomatis saat endpoint produk atau `/health` dipanggil.

## 2. Hubungkan PostgreSQL melalui Vercel Marketplace

1. Push proyek ke repository GitHub.
2. Import repository tersebut di Vercel.
3. Dari dashboard proyek Vercel buka **Storage** atau **Marketplace** dan tambahkan integrasi PostgreSQL, misalnya Neon.
4. Ikuti proses pembuatan database dan hubungkan ke proyek.
5. Pastikan connection string tersedia sebagai environment variable `DATABASE_URL` pada Development, Preview, dan Production sesuai kebutuhan.
6. Jangan menulis connection string di file kode atau mengunggah `.env.local` ke GitHub. File `.env*` sudah diabaikan oleh `.gitignore`.
7. Redeploy proyek setelah mengatur environment variable.

> Catatan: Vercel Postgres lama sudah tidak tersedia. Gunakan penyedia PostgreSQL dari Vercel Marketplace seperti Neon, sesuai ketentuan tugas.

## 3. Alur GitHub, preview, dan production

```bash
git init
git add .
git commit -m "Initial Aurel Hijab website"
git branch -M main
git remote add origin https://github.com/USERNAME/aurel-hijab.git
git push -u origin main
```

Hubungkan repository di Vercel. Push ke `main` akan memicu production deployment otomatis.

Untuk memenuhi preview deployment, buat branch terpisah dan push:

```bash
git checkout -b fitur-perbaikan-katalog
# lakukan satu perubahan kecil, misalnya ubah teks deskripsi pada app/page.js
git add .
git commit -m "Update katalog Aurel Hijab"
git push -u origin fitur-perbaikan-katalog
```

Vercel akan membuat Preview Deployment dengan URL sendiri. Setelah diuji, gabungkan branch melalui Pull Request ke `main`. Pastikan perubahan muncul di production.

## 4. Endpoint pemeriksaan

Buka `https://DOMAIN-VERCEL.vercel.app/health`. Jika berhasil, respons JSON menunjukkan `status: ok` dan `database: connected`. Endpoint ini benar-benar menjalankan query ke database.

Endpoint API produk:
- `GET /api/products` — mengambil semua produk.
- `POST /api/products` — menambahkan produk dengan JSON `{"name":"Pashmina Ceruty","price":45000,"description":"Lembut dan flowy"}`.

## 5. Sebelum dikumpulkan

- Ganti `[NAMA MAHASISWA]` dan `[NIM]` di bagian footer `app/page.js`.
- Pastikan DATABASE_URL hanya disimpan sebagai environment variable.
- Uji menambah produk, refresh halaman, dan pastikan produk masih ada.
- Uji `/health`.
- Simpan URL production, URL preview, dan URL repository GitHub.
- Ambil screenshot dashboard Vercel (deployment, preview, database, environment variable dengan nilai disamarkan) dan aplikasi.
- Buat laporan PDF 3–5 halaman sesuai ketentuan tugas.

## 6. Bantuan AI

Kode awal aplikasi ini dibuat dengan bantuan ChatGPT dan disesuaikan untuk memenuhi ketentuan tugas. Mahasiswa perlu memahami dan mampu menjelaskan konfigurasi serta alur deployment.

## Preview Deployment

Website AUREL HIJAB memiliki Preview Deployment untuk pengujian sebelum perubahan diterapkan ke Production.
