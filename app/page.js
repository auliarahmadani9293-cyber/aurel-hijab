'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const rupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value);

export default function Home() {
  const [products, setProducts] = useState([]);

  // STATUS ADMIN
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    price: '',
    description: ''
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [editingProductId, setEditingProductId] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // MENGAMBIL DATA PRODUK
  const loadProducts = useCallback(async () => {
    try {
      const response = await fetch('/api/products', {
        cache: 'no-store'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal mengambil produk.');
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // MEMERIKSA STATUS LOGIN ADMIN
  useEffect(() => {
    async function checkAdmin() {
      try {
        const response = await fetch('/api/admin/login', {
          cache: 'no-store'
        });

        const data = await response.json();
        setIsAdmin(data.authenticated === true);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthLoading(false);
      }
    }

    checkAdmin();
  }, []);

  // LOGIN ADMIN
  async function handleAdminLogin(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    if (!adminPassword.trim()) {
      setError('Password admin wajib diisi!');
      return;
    }

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          password: adminPassword
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true) {
        throw new Error(
          data.message ||
          data.error ||
          'Password admin salah! Silakan coba lagi.'
        );
      }

      setIsAdmin(true);
      setAdminPassword('');
      setLoginOpen(false);
      setMessage('Login admin berhasil!');
      setError('');

    } catch (err) {
      setIsAdmin(false);
      setError(
        err.message || 'Password admin salah! Silakan coba lagi.'
      );
    }
  }

  // LOGOUT ADMIN
  async function handleAdminLogout() {
    try {
      const response = await fetch('/api/admin/logout', {
        method: 'POST'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Logout gagal.');
      }

      handleCancelEdit();
      setIsAdmin(false);
      setLoginOpen(false);
      setMessage('Kamu berhasil logout.');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // MEMILIH FOTO PRODUK
  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Format gambar harus JPG, PNG, atau WEBP.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 5 MB.');
      event.target.value = '';
      return;
    }

    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }

    setError('');
    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
  }

  // MEMBUKA FORM EDIT
  function handleEdit(product) {
    if (!isAdmin) return;

    setEditingProductId(product.id);

    setForm({
      name: product.name,
      price: String(product.price),
      description: product.description || ''
    });

    setExistingImageUrl(product.image_url || '');
    setSelectedFile(null);
    setPreview(product.image_url || '');

    setMessage('');
    setError('');

    document.getElementById('tambah')?.scrollIntoView({
      behavior: 'smooth'
    });
  }

  // MEMBATALKAN EDIT
  function handleCancelEdit() {
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }

    setEditingProductId(null);
    setExistingImageUrl('');
    setSelectedFile(null);
    setPreview('');

    setForm({
      name: '',
      price: '',
      description: ''
    });

    const imageInput = document.getElementById('product-image');

    if (imageInput) {
      imageInput.value = '';
    }

    setMessage('');
    setError('');
  }

  // MENYIMPAN PRODUK BARU ATAU PERUBAHAN
  async function handleSubmit(event) {
    event.preventDefault();

    if (!isAdmin) {
      setError('Silakan login sebagai admin terlebih dahulu.');
      return;
    }

    setSaving(true);
    setMessage('');
    setError('');

    let uploadedPath = null;

    try {
      let imageUrl = editingProductId
        ? existingImageUrl
        : '';

      // UPLOAD FOTO KE SUPABASE
      if (selectedFile) {
        const fileExt = selectedFile.name
          .split('.')
          .pop()
          .toLowerCase();

        const fileName =
          `${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('produk-hijab')
          .upload(fileName, selectedFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: selectedFile.type
          });

        if (uploadError) {
          throw uploadError;
        }

        uploadedPath = fileName;

        const { data } = supabase.storage
          .from('produk-hijab')
          .getPublicUrl(fileName);

        imageUrl = data.publicUrl;
      }

      // SIMPAN KE DATABASE NEON
      const response = await fetch('/api/products', {
        method: editingProductId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          id: editingProductId,
          price: Number(form.price),
          image_url: imageUrl
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Produk gagal disimpan.');
      }

      const wasEditing = Boolean(editingProductId);

      // RESET FORM
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }

      setForm({
        name: '',
        price: '',
        description: ''
      });

      setSelectedFile(null);
      setPreview('');
      setEditingProductId(null);
      setExistingImageUrl('');

      const imageInput = document.getElementById('product-image');

      if (imageInput) {
        imageInput.value = '';
      }

      setMessage(
        wasEditing
          ? 'Produk berhasil diperbarui!'
          : 'Produk berhasil ditambahkan!'
      );

      await loadProducts();

    } catch (err) {
      // MEMBERSIHKAN FOTO BARU JIKA PENYIMPANAN GAGAL
      if (uploadedPath) {
        const { error: deleteError } = await supabase.storage
          .from('produk-hijab')
          .remove([uploadedPath]);

        if (deleteError) {
          console.error('Gagal membersihkan gambar:', deleteError);
        }
      }

      setError(
        err.message || 'Terjadi kesalahan saat menyimpan produk.'
      );
    } finally {
      setSaving(false);
    }
  }

  // MENGHAPUS PRODUK
  async function handleDelete(product) {
    if (!isAdmin) {
      setError('Silakan login sebagai admin terlebih dahulu.');
      return;
    }

    const confirmed = window.confirm(
      `Apakah kamu yakin ingin menghapus produk "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      const response = await fetch('/api/products', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: product.id
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Produk gagal dihapus.');
      }

      setMessage('Produk berhasil dihapus!');

      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main>
      <div className="announcement">
        ✿ FREE SHIPPING untuk pembelian minimal Rp150.000 ✿
      </div>

      {/* HEADER */}
      <header className="site-header">
        <a className="brand" href="#beranda">
          <span className="brand-mark">A</span>
          <span>
            AUREL<span className="brand-light">HIJAB</span>
            <small>WEAR YOUR GRACE</small>
          </span>
        </a>

        <nav>
          <a href="#beranda">Beranda</a>
          <a href="#koleksi">Koleksi</a>
          <a href="#tentang">Tentang Kami</a>
        </nav>

        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center'
        }}>
          {isAdmin ? (
            <>
              <a className="header-cta" href="#tambah">
                Kelola Produk ↗
              </a>

              <button
                type="button"
                onClick={handleAdminLogout}
                className="header-cta"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              className="header-cta"
              onClick={() => {
                setLoginOpen(!loginOpen);
                setError('');
                setMessage('');
              }}
              disabled={authLoading}
            >
              {authLoading ? 'Memeriksa...' : 'Login Admin ↗'}
            </button>
          )}
        </div>
      </header>

      {/* FORM LOGIN ADMIN */}
      {loginOpen && !isAdmin && (
        <section
          style={{
            maxWidth: '450px',
            margin: '30px auto',
            padding: '25px',
            background: '#fff',
            border: '1px solid #e5d8cf',
            borderRadius: '12px'
          }}
        >
          <h3>Login Administrator</h3>

          <p>Masukkan password untuk mengelola produk.</p>

          <form onSubmit={handleAdminLogin}>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password admin"
              value={adminPassword}
              onChange={(e) => {
                setAdminPassword(e.target.value);
                setError('');
              }}
              style={{
                width: '100%',
                padding: '12px',
                margin: '15px 0'
              }}
            />

            {/* NOTIFIKASI PASSWORD SALAH */}
            {error && (
              <p
                role="alert"
                style={{
                  color: '#d93025',
                  background: '#fdecea',
                  border: '1px solid #f5c2c0',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  margin: '0 0 12px'
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="submit-button"
              style={{ width: '100%' }}
            >
              Masuk sebagai Admin
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setLoginOpen(false);
              setAdminPassword('');
              setError('');
            }}
            style={{ marginTop: '12px' }}
          >
            Tutup
          </button>
        </section>
      )}

      {/* HERO */}
      <section className="hero" id="beranda">
        <div className="hero-copy">
          <p className="eyebrow">ELEGANCE IN EVERY FOLD</p>

          <h1>
            Tampil anggun,
            <br />
            <em>jadi diri sendiri.</em>
          </h1>

          <p className="hero-desc">
            Temukan hijab nyaman dengan pilihan warna cantik
            untuk menemani setiap cerita dan aktivitasmu.
          </p>

          <a className="primary-button" href="#koleksi">
            Jelajahi koleksi <span>→</span>
          </a>

          <div className="hero-note">
            <span>✳</span> Nyaman dipakai, mudah dipadukan.
          </div>
        </div>

        <div
          className="hero-art"
          aria-label="Ilustrasi koleksi hijab Aurel Hijab"
        >
          <div className="art-circle circle-one"></div>
          <div className="art-circle circle-two"></div>
          <div className="fabric fabric-back"></div>
          <div className="fabric fabric-front"></div>

          <div className="art-tag">
            THE EVERYDAY
            <br />
            <b>COLLECTION</b>
          </div>

          <div className="art-caption">
            Softness you
            <br />
            can feel.
          </div>
        </div>
      </section>

      {/* KEUNGGULAN */}
      <section className="benefits" id="tentang">
        <div>
          <span>✿</span>
          <p>
            <b>Bahan pilihan</b>
            <small>Lembut dan nyaman</small>
          </p>
        </div>

        <div>
          <span>♡</span>
          <p>
            <b>Warna timeless</b>
            <small>Mudah dipadukan</small>
          </p>
        </div>

        <div>
          <span>✧</span>
          <p>
            <b>Dibuat dengan cinta</b>
            <small>Untuk setiap harimu</small>
          </p>
        </div>
      </section>

      {/* KATALOG PRODUK */}
      <section className="catalog section-wrap" id="koleksi">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PILIHAN UNTUKMU</p>
            <h2>
              Koleksi <em>favorit.</em>
            </h2>
          </div>

          <p className="section-sub">
            Temukan teman terbaik untuk penampilan sehari-harimu.
          </p>
        </div>

        {error && (
          <div className="notice error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="empty-state">
            Memuat koleksi...
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            {isAdmin
              ? 'Belum ada produk. Tambahkan produk pertama melalui formulir di bawah.'
              : 'Koleksi produk akan segera hadir.'}
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product, index) => (
              <article className="product-card" key={product.id}>
                <div
                  className={`product-visual visual-${index % 4}`}
                  style={{
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      loading="lazy"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                    />
                  ) : (
                    <div className="scarf-shape"></div>
                  )}

                  <span className="product-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="visual-label">
                    AUREL ESSENTIALS
                  </span>
                </div>

                <div className="product-info">
                  <div>
                    <h3>{product.name}</h3>
                    <p>
                      {product.description ||
                        'Hijab pilihan Aurel Hijab.'}
                    </p>
                  </div>

                  <strong>{rupiah(product.price)}</strong>

                  {/* TOMBOL EDIT DAN HAPUS KHUSUS ADMIN */}
                  {isAdmin && (
                    <div
                      className="product-actions"
                      style={{
                        display: 'flex',
                        gap: '10px',
                        marginTop: '15px'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleEdit(product)}
                        style={{
                          flex: 1,
                          padding: '10px',
                          border: '1px solid #9b786b',
                          background: '#fff',
                          color: '#725044',
                          cursor: 'pointer',
                          borderRadius: '6px'
                        }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        style={{
                          flex: 1,
                          padding: '10px',
                          border: 'none',
                          background: '#a64f4f',
                          color: '#fff',
                          cursor: 'pointer',
                          borderRadius: '6px'
                        }}
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="catalog-foot">
          Menampilkan {products.length} produk dari database
        </div>
      </section>

      {/* FORM TAMBAH DAN EDIT KHUSUS ADMIN */}
      {isAdmin && (
        <section className="add-section" id="tambah">
          <div className="add-intro">
            <p className="eyebrow">KELOLA KATALOG</p>

            <h2>
              {editingProductId ? (
                <>
                  Ubah produk
                  <br />
                  <em>pilihanmu.</em>
                </>
              ) : (
                <>
                  Tambahkan produk
                  <br />
                  <em>terbaru.</em>
                </>
              )}
            </h2>
          </div>

          <form className="product-form" onSubmit={handleSubmit}>
            <h3>
              {editingProductId
                ? 'Form edit produk'
                : 'Form tambah produk'}
            </h3>

            <p className="form-hint">
              Lengkapi detail produk di bawah ini.
            </p>

            <label htmlFor="name">Nama produk</label>

            <input
              id="name"
              required
              maxLength="120"
              placeholder="Contoh: Pashmina Ceruty"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />

            <label htmlFor="price">Harga (Rp)</label>

            <input
              id="price"
              required
              type="number"
              min="0"
              step="1000"
              placeholder="Contoh: 45000"
              value={form.price}
              onChange={(e) =>
                setForm({ ...form, price: e.target.value })
              }
            />

            <label htmlFor="product-image">Foto produk</label>

            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />

            {preview && (
              <div style={{ margin: '12px 0' }}>
                <p>Pratinjau foto:</p>

                <img
                  src={preview}
                  alt="Pratinjau produk"
                  style={{
                    width: '180px',
                    height: '180px',
                    objectFit: 'cover',
                    borderRadius: '12px'
                  }}
                />
              </div>
            )}

            <label htmlFor="description">Deskripsi</label>

            <textarea
              id="description"
              rows="4"
              maxLength="500"
              placeholder="Tulis bahan, pilihan warna, atau keunggulan produk..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />

            <button
              className="submit-button"
              disabled={saving}
              type="submit"
            >
              {saving
                ? 'Mengunggah dan menyimpan...'
                : editingProductId
                  ? 'Simpan perubahan'
                  : 'Simpan produk'}

              <span>→</span>
            </button>

            {editingProductId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '10px',
                  background: '#eee5df',
                  color: '#725044',
                  border: 'none',
                  cursor: 'pointer',
                  borderRadius: '6px'
                }}
              >
                Batal edit
              </button>
            )}

            {message && (
              <p className="notice success">
                {message}
              </p>
            )}

            {error && (
              <p className="notice error">
                {error}
              </p>
            )}
          </form>
        </section>
      )}

      {/* FOOTER */}
      <footer>
        <a className="brand footer-brand" href="#beranda">
          <span className="brand-mark">A</span>
          <span>
            AUREL<span className="brand-light">HIJAB</span>
            <small>WEAR YOUR GRACE</small>
          </span>
        </a>

        <p>© 2026 Aurel Hijab. Dibuat dengan sepenuh hati.</p>

        <div className="student-info">
          Dibuat oleh: <b>AULIA RAHMADANI</b> · NIM: <b>241011700125</b>
        </div>
      </footer>
    </main>
  );
}
