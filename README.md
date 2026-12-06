# SIM PMB Ruswati

Sistem Informasi Manajemen Pelayanan Kesehatan untuk **Praktik Mandiri Bidan (PMB) Ruswati**. Aplikasi web ini melayani dua peran pengguna: **BIDAN** (pencatatan rekam medis ANC, imunisasi, KB, kunjungan umum, inventaris obat FEFO, jadwal praktik, dan laporan) serta **PASIEN** (portal janji temu, riwayat kunjungan ramah awam, dan pengelolaan anggota keluarga).

## Stack Teknologi

- **Framework**: Next.js 16.4.2 (App Router, `src/`), React 19, TypeScript (`strict`)
- **Styling & Tipografi**: Tailwind CSS 4, `@fontsource/ibm-plex-sans`, ikon `lucide-react`
- **Database & ORM**: PostgreSQL (Supabase), Prisma ORM 7.10.1 (`@prisma/adapter-pg`, client di `src/generated/prisma`)
- **Autentikasi**: Supabase Auth melalui `@supabase/ssr`
- **Validasi & Formulir**: Zod 4 + React Hook Form
- **Ekspor Laporan**: `jspdf` + `jspdf-autotable` (PDF) dan `exceljs` (Excel `.xlsx`)
- **Pengujian**: Vitest + React Testing Library

## Variabel Lingkungan

Salin `.env.example` menjadi `.env` dan isi nilainya sesuai proyek Supabase Anda. Daftar nama variabel lingkungan yang dibutuhkan:

- `DATABASE_URL` (di produksi gunakan URL Supabase **Transaction pooler** pada port `6543`)
- `DIRECT_URL` (koneksi langsung PostgreSQL pada port `5432`, khusus untuk migrasi skema)
- `DATABASE_POOL_MAX` (opsional; batas maksimum koneksi per *instance* serverless, *default* `3`, di produksi cukup `1` sampai `3`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (opsional di lokal; kunci publik Cloudflare Turnstile untuk perlindungan CAPTCHA tak terlihat pada halaman masuk, daftar, dan lupa sandi)

## Cara Menjalankan Lokal

1. Pasang dependensi (otomatis menjalankan `prisma generate` lewat `postinstall`):
   ```bash
   npm install
   ```
2. Salin berkas variabel lingkungan dan lengkapi nilainya:
   ```bash
   cp .env.example .env
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di peramban.

## Perintah Pengujian, Pemeriksaan, dan Build

- **Lint kode**: `npm run lint`
- **Periksa tipe TypeScript**: `npx tsc --noEmit`
- **Jalankan seluruh uji unit & integrasi**: `npm test` (atau `npx vitest run`)
- **Periksa batas ukuran berkas (maksimal 300 baris per berkas di `src/`)**: `npm run cek:baris`
- **Build produksi**: `npm run build`

## Catatan Keamanan

- **Jangan pernah melakukan commit berkas `.env`** atau kredensial apa pun ke repositori Git.
- Hanya gunakan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; dilarang memakai atau menyimpan `service_role` / secret key di repositori.
- Karena Prisma melewati Row Level Security (RLS), seluruh kueri dan mutasi data rekam medis wajib difilter di sisi server berdasarkan pengguna yang login (`requireBidan()`, `requirePasien()`, `requirePasienTertaut()`).
- Pembatasan percobaan masuk (*brute force*) diterapkan di server melalui tabel `login_throttle` (dengan RLS aktif dan akses hanya via Prisma): 5 kegagalan kredensial dalam 15 menit pada satu akun atau 20 kegagalan dalam 15 menit dari satu alamat IP akan mengunci percobaan masuk selama 15 menit tanpa menyimpan email maupun IP asli (hanya hash SHA-256), serta pendaftaran dan pengaturan ulang sandi mewajibkan kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.
- Dilarang mencatat (*log*) data pasien atau rekam medis ke konsol; gunakan hanya data *dummy* untuk pengujian.
