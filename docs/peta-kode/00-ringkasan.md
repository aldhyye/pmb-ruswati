# Peta Kode SIM PMB Ruswati — Dokumen 00: Ringkasan Proyek

Dokumen ini disusun sebagai panduan komprehensif bagi mahasiswa untuk menjelaskan arsitektur, alur data, dan keputusan teknologi pada sistem kepada dosen pembimbing.

---

## 1. Gambaran Umum Proyek

### 1.1 Tujuan Sistem
Sistem Informasi Manajemen Praktik Mandiri Bidan Ruswati (disingkat **SIM PMB Ruswati**) adalah aplikasi berbasis web yang dibangun untuk mendigitalkan dan mengintegrasikan seluruh alur pelayanan kesehatan ibu dan anak, keluarga berencana, imunisasi, dan pemeriksaan umum pada Praktik Mandiri Bidan (PMB) Ruswati. Sistem dirancang dalam konteks pelaksanaan Kerja Praktik Universitas Muhammadiyah Purwokerto (UMP) dengan durasi siklus pengembangan 4 minggu.

### 1.2 Pengguna Sistem
Sistem hanya mengenal **dua peran (role)** yang terisolasi secara tegas di tingkat basis data:
1. **BIDAN (Admin Tunggal)**:
   - Mengelola rekam medis pasien (Antenatal Care/ANC, Umum, Imunisasi, KB).
   - Mengelola inventaris obat dan mutasi stok berbasis batch kedaluwarsa.
   - Mengatur jadwal praktik, kuota harian, hari libur operasional, dan konfirmasi janji temu (*appointment*).
   - Menautkan atau memutus tautan akun portal pasien, serta mencetak laporan resmi (PDF dan Excel).
2. **PASIEN**:
   - Pasien dapat berupa individu yang memiliki akun portal web mandiri, maupun pasien tanpa akun (misalnya bayi, balita, atau lansia yang dicatat langsung oleh bidan).
   - Satu akun portal pasien dapat mengelola beberapa profil anggota keluarga (maksimal 6 orang, misalnya ibu dan anak-anaknya).
   - Pasien dapat melihat ringkasan riwayat kunjungan (tanpa catatan rahasia internal bidan) dan melakukan pemesanan (*booking*) janji temu secara mandiri.

### 1.3 Teknologi dan Alasan Pemilihan
* **Next.js 16 (App Router)**:
  - Dipilih karena arsitektur *React Server Components* (RSC) memproses logika bisnis, kueri database, dan pemeriksaan otorisasi langsung di server tanpa mengekspos kode sensitif ke browser.
  - Memanfaatkan *Server Actions* untuk penanganan mutasi data formulir tanpa memerlukan konfigurasi endpoint REST API terpisah, serta memanfaatkan *Route Protection* tingkat jaringan via `src/proxy.ts`.
* **React 19 & TypeScript Strict Mode**:
  - Memastikan *type-safety* (keamanan tipe data) menyeluruh dari skema basis data, logika validasi, hingga tampilan komponen, mencegah kesalahan *runtime* (seperti *undefined error*).
* **Prisma ORM 7 (Object-Relational Mapping)**:
  - Penghubung kode aplikasi dengan PostgreSQL. Prisma menghasilkan representasi data bertipe aman (*type-safe client*).
  - Dipadukan dengan *driver adapter* `@prisma/adapter-pg` yang efisien dalam mengelola *connection pool* untuk lingkungan *serverless*.
* **PostgreSQL (Supabase)**:
  - Basis data relasional yang andal dengan dukungan integritas referensial (ACID: *Atomicity, Consistency, Isolation, Durability*).
  - Mendukung penguncian konkurensi tingkat transaksi (`pg_advisory_xact_lock`) untuk mencegah perebutan kuota booking janji temu.
* **Supabase Auth (@supabase/ssr)**:
  - Layanan autentikasi terkelola berbasis standar industri dengan enkripsi kata sandi kuat, alur PKCE (*Proof Key for Code Exchange*) untuk pemulihan kata sandi, dan pengelolaan token JWT (*JSON Web Token*) yang aman di dalam cookie HTTP-only.
* **Zod & React Hook Form**:
  - Pustaka validasi skema deklaratif. Skema Zod yang sama dipakai ganda (*isomorphic*): memvalidasi input secara instan di sisi klien untuk kenyamanan pengguna, dan memvalidasi ulang secara mutlak di sisi server demi keamanan data medis.
* **Tailwind CSS & Token Desain PMB**:
  - Sistem gaya *utility-first* tanpa dependensi UI eksternal yang berat. Mengikuti Design Brief: mode terang konsisten, target sentuh minimal 44–48px (standar aksesibilitas WCAG), tipografi ramah medis (IBM Plex Sans), dan warna ramah (Teal/Paper/Ink).

---

## 2. Struktur Folder & Statistik Berkas Nyata

Berdasarkan pelacakan Git (`git ls-files src prisma scripts`), repositori memuat total **466 berkas kode terlacak** (di luar pustaka otomatis `node_modules/`, cache `.next/`, dan kode generate `src/generated/`):

* **`src/app/`**: **171 berkas** (rute halaman, layout, server actions, dan subkomponen rute):
  - `src/app/bidan/`: **119 berkas** (portal bidan: pasien, kunjungan, obat, jadwal, pengaturan, akun pasien, laporan).
  - `src/app/pasien/`: **32 berkas** (portal pasien: beranda, booking janji temu, riwayat, keluarga, profil).
  - `src/app/(auth)/`: **10 berkas** (rute autentikasi publik: masuk, daftar, lupa sandi, atur ulang sandi).
  - `src/app/auth/`: **2 berkas** (penanganan sesi: callback PKCE dan handler keluar).
  - `src/app/api/`: **2 berkas** (route handler streaming: ekspor laporan PDF/Excel dan unduh kartu stok CSV).
  - Akar `src/app/`: **6 berkas** (`globals.css`, `layout.tsx`, `page.tsx`, `error.tsx`, `not-found.tsx`, `favicon.ico`).
* **`src/components/`**: **123 berkas** (113 berkas komponen UI terstandarisasi, form wizard, navigasi + 10 berkas pengujian Vitest).
* **`src/lib/`**: **168 berkas** (97 berkas logika bisnis, kueri database, validasi Zod + 71 berkas pengujian Vitest).
* **`src/proxy.ts`**: **1 berkas** (penjaga gerbang jaringan dan penyegar token sesi Supabase).
* **`prisma/`**: **2 berkas** (`prisma/schema.prisma` dan migrasi manual DDL SQL `prisma/migrations/20261102_revisi_rekam_medis/migration.sql`).
* **`scripts/`**: **1 berkas** (`scripts/cek-baris.mjs` penjaga aturan batas 300 baris).

> **Statistik Pengujian**: Repositori memiliki total **83 berkas tes** (71 di `src/lib/`, 10 di `src/components/`, 2 di `src/app/`) dengan **613 kasus uji** yang seluruhnya lulus (`vitest run`).

```text
pmb-ruswati/
├── .env.example              # Contoh variabel lingkungan (tanpa rahasia)
├── AGENTS.md                 # Aturan arsitektur, keamanan rekam medis, dan standar kode
├── package.json              # Definisi dependensi dan skrip proyek
├── prisma.config.ts          # Konfigurasi Prisma CLI v7
├── next.config.ts            # Konfigurasi Next.js 16
├── tsconfig.json             # Konfigurasi TypeScript strict mode
├── vitest.config.ts          # Konfigurasi framework unit test Vitest
├── eslint.config.mjs         # Aturan linting ESLint
├── prisma/
│   ├── schema.prisma         # Definisi 17 model database relasional
│   └── migrations/           # Skrip DDL migrasi SQL manual untuk database produksi
├── scripts/
│   └── cek-baris.mjs         # Skrip otomatis penjaga batas maksimal 300 baris per berkas
├── docs/
│   └── peta-kode/            # Dokumentasi arsitektur dan peta kode (dokumen ini)
└── src/
    ├── proxy.ts              # Titik masuk jaringan: refresh sesi Supabase & redirect awal
    ├── app/                  # Rute Next.js App Router (Halaman, Layout, Server Actions)
    │   ├── (auth)/           # Rute publik (masuk, daftar, lupa-sandi, atur-ulang-sandi)
    │   ├── api/              # Route Handler (ekspor laporan, unduh kartu stok)
    │   ├── auth/             # Callback Supabase PKCE dan pembersih sesi (/auth/keluar)
    │   ├── bidan/            # Seluruh modul portal bidan (pasien, obat, kunjungan, laporan)
    │   └── pasien/           # Seluruh modul portal pasien (janji, riwayat, keluarga, profil)
    ├── components/           # Komponen UI bersama (form wizard, tombol, input tanggal)
    ├── generated/            # (Otomatis) Prisma Client yang dihasilkan generator prisma-client
    └── lib/                  # Logika bisnis inti, validasi Zod, kueri database, helper
```

---

## 3. Diagram Alur Sistem (Mermaid)

### (a) Alur Satu Permintaan Halaman dari Browser Sampai Data Tampil
Diagram ini menjelaskan bagaimana pengamanan berlapis bekerja: proxy memeriksa token JWT di cookie, Server Component menjalankan otorisasi peran dari tabel `profiles` di database PostgreSQL, lalu Prisma mengambil data dengan *connection pool* yang aman.

```mermaid
sequenceDiagram
    autonumber
    actor Pengguna as Browser (Pengguna)
    participant Proxy as src/proxy.ts (Network Boundary)
    participant SC as Server Component (page.tsx / layout.tsx)
    participant Auth as src/lib/auth.ts (requireX)
    participant Query as src/lib/queries/ (Logika Kueri)
    participant Prisma as src/lib/prisma.ts (PrismaClient Singleton)
    participant DB as PostgreSQL (Supabase)

    Pengguna->>Proxy: Permintaan HTTP (URL + Cookie Sesi)
    Proxy->>Proxy: Periksa getClaims() & refresh cookie jika kedaluwarsa
    alt Tidak Ada Sesi & Rute Terproteksi
        Proxy-->>Pengguna: Redirect 307 ke /masuk
    else Sesi Valid / Rute Terbuka
        Proxy->>SC: Lanjutkan permintaan dengan header cookie baru
        SC->>Auth: Panggil requireBidan() atau requirePasienTertaut()
        Auth->>DB: Kueri supabase.auth.getUser() & prisma.profile.findUnique()
        alt Peran Tidak Cocok / Profil Hilang
            Auth-->>Pengguna: Redirect ke /auth/keluar atau notFound()
        else Otorisasi Sah
            Auth-->>SC: Kembalikan objek { user, profile, patient }
            SC->>Query: Eksekusi fungsi kueri data spesifik
            Query->>Prisma: Prisma.model.findMany / findUnique
            Prisma->>DB: Kueri SQL terparameter via @prisma/adapter-pg
            DB-->>Prisma: Hasil data relasional (ACID)
            Prisma-->>Query: Objek data bertipe TypeScript
            Query-->>SC: Data terformat
            SC-->>Pengguna: Render HTML & RSC Payload (Aman tanpa bocor credential)
        end
    end
```

---

### (b) Alur Login dan Penentuan Peran (Role Resolution)
Menjelaskan proses login dengan validasi Cloudflare Turnstile (`appearance="interaction-only"`), verifikasi sandi oleh Supabase Auth, dan pembacaan peran mutlak dari database (bukan dari token JWT klien yang rawan dimanipulasi).

```mermaid
flowchart TD
    A["Pengguna Mengisi Form Login (/masuk)"] --> B["Verifikasi Turnstile CAPTCHA (Klien: interaction-only)"]
    B --> C["Kirim FormData ke Server Action masukAction()"]
    C --> D{"Validasi Zod Server (email, password, captchaToken)"}
    D -- "Gagal" --> E["Kembalikan Pesan Galat Bahasa Indonesia"]
    D -- "Lolos" --> F["Panggil supabase.auth.signInWithPassword()"]
    F -- "Kredensial Salah" --> G["Tampilkan 'Email atau kata sandi salah.'"]
    F -- "Berhasil" --> H["Ambil user.id dari Sesi Supabase"]
    H --> I["Kueri prisma.profile.findUnique({ where: { id: user.id } })"]
    I --> J{"Apakah Profile Ada di Database?"}
    J -- "Tidak Ada" --> K["Panggil supabase.auth.signOut(), Redirect /auth/keluar"]
    J -- "Ada" --> L{"Apa Nilai profile.role?"}
    L -- "BIDAN" --> M["Set Sesi Selesai, Redirect ke /bidan"]
    L -- "PASIEN" --> N["Set Sesi Selesai, Redirect ke /pasien"]
```

---

### (c) Alur Booking Janji Temu dari Portal Pasien
Menjelaskan bagaimana kuota harian dan batasan jadwal praktik dilindungi dari pemesanan berlebih (*overbooking*) menggunakan kunci konkurensi `pg_advisory_xact_lock`.

```mermaid
flowchart TD
    A["Pasien Mengisi Form Booking (/pasien/janji)"] --> B["Validasi Skema Zod (bookingJanjiSchema)"]
    B --> C["Server Action buatJanjiPasienAction()"]
    C --> D["requirePasienTertaut() memastikan pasienId sah dari user.id"]
    D --> E["Mulai Transaksi Prisma: prisma.$transaction"]
    E --> F["Kunci Advisory Transaksi: pg_advisory_xact_lock(hash(tanggal))"]
    F --> G["Baca ClinicSetting (kuotaHarian, hariBuka, maksHariBooking)"]
    G --> H["Baca ClinicClosure (cek apakah tanggal sedang diliburkan)"]
    H --> I{"Cek Aturan: Hari Libur / Di Luar Rentang / Hari Tutup?"}
    I -- "Ya" --> J["Rollback Transaksi: Lempar Galat Jadwal"]
    I -- "Tidak" --> K{"Cek Jumlah Janji Pasien pada Tanggal Sama (Maks 1)"}
    K -- "Sudah Ada" --> L["Rollback: Pasien sudah punya janji di hari ini"]
    K -- "Belum Ada" --> M{"Cek Total Janji Mendatang Pasien (Maks 3)"}
    M -- ">= 3" --> N["Rollback: Melebihi kuota maksimal janji aktif"]
    M -- "< 3" --> O{"Hitung Janji Terisi Klinik pada Tanggal Tersebut >= Kuota?"}
    O -- "Penuh" --> P["Rollback: Kuota klinik untuk tanggal ini sudah penuh"]
    O -- "Tersedia" --> Q["Insert Appointment (status: MENUNGGU)"]
    Q --> R["Commit Transaksi & Lepas Kunci Advisory Otomatis"]
    R --> S["Panggil revalidatePath() & Beri Notifikasi Sukses"]
```

---

### (d) Alur Pelayanan Kunjungan dengan Pemberian Obat dan Pengurangan Stok (FEFO)
Menjelaskan penerapan prinsip **FEFO** (*First Expired, First Out*: batch obat yang kedaluwarsa lebih awal harus dikeluarkan terlebih dahulu) dalam satu transaksi database atomik.

```mermaid
sequenceDiagram
    autonumber
    actor Bidan as Bidan
    participant Form as AncForm / UmumForm (Klien)
    participant Action as saveAncVisitAction / saveGeneralVisitAction
    participant ObatHelper as simpanObatDiberikan() (src/lib/queries/obat-diberikan.ts)
    participant StokHelper as keluarkanStok() (src/lib/queries/stok.ts)
    participant DB as PostgreSQL Database

    Bidan->>Form: Isi pemeriksaan fisik, diagnosis, dan pilih obat
    Form->>Action: Kirim payload via Server Action
    Action->>DB: Mulai prisma.$transaction
    Action->>DB: Buat MedicalRecord & Entitas Spesifik (AncRecord / GeneralRecord)
    Action->>ObatHelper: Kirim daftar obat yang diberikan
    loop Untuk Setiap Baris Obat
        ObatHelper->>DB: Ambil StockBatch aktif (jumlahSisa > 0) terurut kedaluwarsa ASC (FEFO)
        alt Total Stok Batch < Kebutuhan
            ObatHelper-->>Action: Lempar Error: Stok obat tidak mencukupi
            Action-->>DB: ROLLBACK SELURUH TRANSAKSI (Tidak ada data tersimpan)
        else Stok Mencukupi
            ObatHelper->>StokHelper: Kurangi batch satu per satu hingga kebutuhan terpenuhi
            StokHelper->>DB: UPDATE stock_batches SET jumlah_sisa = jumlah_sisa - terpakai
            StokHelper->>DB: INSERT INTO stock_movements (tipe: KELUAR, batchId, jumlah, recordMedicineId)
            ObatHelper->>DB: INSERT INTO record_medicines (recordId, medicineId, namaObat, jumlah)
        end
    end
    Action->>DB: COMMIT TRANSAKSI (Data kunjungan dan pengurangan stok sah)
    Action-->>Bidan: Redirect ke halaman sukses kunjungan
```

---

### (e) Alur Edit Kunjungan dengan Revisi dan Koreksi Stok
Menjelaskan bagaimana integritas rekam medis dilindungi: perubahan dicatat dalam tabel riwayat revisi, perselisihan konkurensi dicegah via `updatedAt`, dan koreksi stok dikembalikan secara akurat ke batch asal.

```mermaid
flowchart TD
    A["Bidan Membuka Halaman Edit (/kunjungan/[recordId]/edit)"] --> B["Form Memuat Data Kunjungan, Obat, dan nilai terakhirDiperbarui"]
    B --> C["Bidan Mengubah Data / Obat & Mengisi Alasan Koreksi"]
    C --> D["Server Action editVisitAction() diuji via requireBidan()"]
    D --> E["Mulai Transaksi Prisma: prisma.$transaction"]
    E --> F["Ambil Data Rekam Medis Terkini dari Database"]
    F --> G{"Apakah record.updatedAt == terakhirDiperbarui?"}
    G -- "Tidak Sama (Ada Bidan Lain Mengedit Duluan)" --> H["Rollback: Lempar DataSudahBerubahError (Optimistic Concurrency Control)"]
    G -- "Sama" --> I["Bandingkan Snapshot Sebelum vs Sesudah"]
    I --> J{"Apakah Ada Perubahan Data atau Obat?"}
    J -- "Tidak Ada yang Berubah" --> K["Batalkan Proses (Tidak ada revisi palsu/kosong)"]
    J -- "Ada Perubahan" --> L["Jalankan koreksiStokKunjungan()"]
    L --> M{"Apakah Obat Dikurangi / Dihapus?"}
    M -- "Ya" --> N["Kembalikan stok ke StockBatch asal (LIFO), catat StockMovement MASUK"]
    L --> O{"Apakah Obat Ditambah / Obat Baru?"}
    O -- "Ya" --> P["Keluarkan stok batch secara FEFO, catat StockMovement KELUAR"]
    P -- "Stok Kurang" --> Q["Rollback Transaksi: Gagalkan Koreksi"]
    N & P --> R["Update Data Rekam Medis & Set updatedAt = NOW()"]
    R --> S["Simpan ke medical_record_revisions (snapshotSebelum, snapshotSesudah, alasan, diubahOlehId)"]
    S --> T["Commit Transaksi & Revalidasi Cache Halaman"]
```

---

### (f) Alur Pembuatan Laporan dan Ekspor (PDF & Excel)
Menjelaskan bagaimana laporan praktik dibuat secara *serverless* tanpa dependensi Chromium/browser berat, menjaga privasi rekam medis pasien.

```mermaid
sequenceDiagram
    autonumber
    actor Bidan as Bidan
    participant Page as /bidan/laporan/[jenis]
    participant Registry as src/lib/laporan/registry.ts
    participant Handler as Route Handler /api/laporan/ekspor
    participant PDFLib as src/lib/laporan/pdf.ts (jspdf + autotable)
    participant ExcelLib as src/lib/laporan/excel.ts (exceljs)
    participant DB as PostgreSQL Database

    Bidan->>Page: Pilih jenis laporan (mis. Kunjungan Bulanan / ANC / Stok Obat)
    Page->>Registry: Cari definisi laporan berdasarkan parameter jenis
    Page->>DB: Kueri data agregat / klinis terfilter periode
    Page-->>Bidan: Tampilkan pratinjau tabel di browser
    Bidan->>Handler: Klik "Unduh PDF" atau "Unduh Excel"
    Handler->>Handler: requireBidan() memeriksa sesi server
    Handler->>Registry: Ambil konfigurasi kolom & query generator
    Handler->>DB: Eksekusi kueri terparameter (Maksimal 5.000 baris batas aman)
    alt Format PDF
        Handler->>PDFLib: Susun dokumen PDF (Kop resmi ClinicSetting, Header tabel berulang, Tanda tangan Bidan)
        PDFLib-->>Handler: Buffer binary application/pdf
    else Format Excel
        Handler->>ExcelLib: Susun file .xlsx (Header tebal hijau teal, lebar kolom pas, sel angka tabular)
        ExcelLib-->>Handler: Buffer binary application/vnd.openxmlformats...
    end
    Handler-->>Bidan: Streaming unduhan berkas langsung ke perangkat pengguna
```

---

## 4. Bagian "Perlu Dicek" (Catatan Kritis Mahasiswa & Dosen)

Berikut adalah beberapa aspek teknis nyata yang perlu diperhatikan saat pengujian atau pemaparan kepada dosen pembimbing:

1. **Status Migrasi DDL SQL Manual**:
   - Berkas migrasi `prisma/migrations/20261102_revisi_rekam_medis/migration.sql` menambahkan kolom `"updatedAt"` (camelCase) pada `medical_records` dan membuat tabel `medical_record_revisions`.
   - *Status Aktual*: Skrip SQL ini **telah dieksekusi secara manual** di Supabase SQL Editor karena repositori belum memiliki *baseline* riwayat migrasi `prisma migrate`. Kolom dan tabel sudah aktif di basis data produksi.
2. **Ketergantungan Jaringan pada Widget Turnstile**:
   - `src/components/ui/TurnstileWidget.tsx` memuat skrip pihak ketiga dari Cloudflare (`challenges.cloudflare.com`).
   - *Status*: Bila lingkungan pengujian lokal tidak memiliki akses internet atau domain Cloudflare diblokir oleh firewall jaringan kampus, token CAPTCHA tidak akan terbit sehingga pengiriman form masuk/daftar akan tertahan pada validasi Turnstile.
3. **Penyimpanan Pasien Aktif Berbasis Cookie**:
   - Pemilihan anggota keluarga aktif disimpan di dalam cookie HTTP `pasien_aktif_id`.
   - *Status*: Jika pengguna membuka dua tab browser secara bersamaan untuk dua anggota keluarga yang berbeda, pengiriman formulir pada tab pertama akan memakai pasien aktif yang terakhir dipilih pada tab kedua. Hal ini merupakan karakteristik umum arsitektur sesi berbasis cookie yang perlu dijelaskan bila ditanyakan oleh dosen penguji.
