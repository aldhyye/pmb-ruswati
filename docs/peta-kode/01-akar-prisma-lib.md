# Peta Kode SIM PMB Ruswati — Dokumen 01: Akar Proyek, Prisma, dan src/lib/

Dokumen ini merinci setiap berkas konfigurasi di akar repositori, model basis data pada Prisma ORM, skrip otomatis, berkas root aplikasi, serta seluruh 97 berkas logika pada `src/lib/`.

---

## 1. Berkas di Akar Proyek

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `package.json` | Mendefinisikan metadata aplikasi, dependensi pustaka produksi (Next.js, Prisma, Supabase, Tailwind, Zod), dependensi pengembangan, dan perintah skrip eksekusi. | npm, Node.js, Vercel build |
| `package-lock.json` | Mengunci versi pohon dependensi npm secara deterministik agar hasil instalasi identik di semua komputer dan server produksi. | npm install |
| `next.config.ts` | Konfigurasi runtime Next.js 16 (kompilator Turbopack, pengaturan bundle, dan pengecualian header). | Next.js engine, Vercel |
| `prisma.config.ts` | Konfigurasi Prisma CLI versi 7 untuk memuat file skema dan opsi migrasi. | Prisma CLI (`npx prisma`) |
| `tsconfig.json` | Konfigurasi kompilator TypeScript dengan aturan ketat (*strict mode*), target ES2022, dan pemetaan path alias `@/*` ke `./src/*`. | TypeScript compiler (`tsc`), IDE |
| `eslint.config.mjs` | Konfigurasi *linter* ESLint format modular (flat config) untuk menjaga standar kualitas kode dan mendeteksi kesalahan sintaksis. | `npm run lint`, VSCode ESLint |
| `vitest.config.ts` | Konfigurasi framework pengujian otomatis Vitest, alias modul `@/*`, dan lingkungan pengujian Node.js/jsdom. | Vitest (`npm test`) |
| `AGENTS.md` | Dokumen panduan arsitektur, batasan 300 baris, aturan keamanan rekam medis (RLS bypass handler), aturan inventaris stok, dan standar token desain. | Panduan pengembang dan AI Agent |
| `README.md` | Dokumentasi perkenalan repositori, cara instalasi lokal, konfigurasi variabel lingkungan, dan gambaran umum fitur proyek. | Pengembang baru / publik |
| `.env.example` | Contoh templat variabel lingkungan publik (`NEXT_PUBLIC_SUPABASE_URL`, kunci anonim publik Supabase, dll.) tanpa nilai rahasia. | Pengembang lokal saat setup awal |
| `.gitignore` | Mendefinisikan berkas dan folder yang tidak boleh diunggah ke Git (seperti `.env`, `.next/`, `node_modules/`, log). | Git |
| `next-env.d.ts` | Deklarasi tipe TypeScript otomatis dari Next.js untuk mendukung impor aset dan tipe bawaan framework. | TypeScript compiler |
| `skills-lock.json` | Berkas pengunci konfigurasi *skills* dan perkakas otomatis agen Antigravity yang digunakan selama pengembangan. | Sistem perkakas agen |
| `tsconfig.tsbuildinfo` | Berkas cache kompilasi bertahap (*incremental build*) TypeScript untuk mempercepat waktu kompilasi berikutnya. | TypeScript compiler (`tsc`) |

---

## 2. Struktur Basis Data (prisma/schema.prisma)

Aplikasi menggunakan **Prisma ORM 7** dengan penyedia PostgreSQL. Basis data memiliki **17 model relasional** utama pada `prisma/schema.prisma`:

### 2.1 Model Autentikasi dan Identitas
1. **`Profile` (`profiles`)**:
   - *Fungsi*: Menyimpan profil pengguna yang terikat 1-ke-1 dengan tabel `auth.users` Supabase via UUID `id`.
   - *Kolom Penting*: `id` (PK, UUID), `email`, `role` (enum `Role`: `BIDAN` atau `PASIEN`), `createdAt`.
   - *Relasi*: Memiliki relasi 1-ke-banyak dengan `Patient` (sebagai penanggung jawab akun keluarga) dan `MedicalRecordRevision` (bidan pencatat revisi).
2. **`Patient` (`patients`)**:
   - *Fungsi*: Menyimpan data demografi pasien rekam medis di klinik. Pasien bisa memiliki akun portal (`userId` terisi) atau tidak memiliki akun (`userId` bernilai `null`).
   - *Kolom Penting*: `id` (PK, UUID), `userId` (FK opsional ke `Profile`), `nama`, `rmSeq` (nomor urut RM), `nik`, `tanggalLahir`, `jenisKelamin`, `alamat`, `noHp`, `namaOrangTua` (wajib untuk balita), `aktif` (boolean).
   - *Relasi*: Terhubung ke `Profile`, `MedicalRecord`, `Appointment`, dan `PregnancyHistory`.

### 2.2 Model Rekam Medis (Medical Records)
3. **`MedicalRecord` (`medical_records`)**:
   - *Fungsi*: Entitas induk kunjungan pasien. Satu kunjungan memiliki satu jenis layanan.
   - *Kolom Penting*: `id` (PK, UUID), `patientId` (FK), `tanggal` (waktu kunjungan), `jenis` (enum: `ANC`, `UMUM`, `IMUNISASI`, `KB`), `keluhan`, `tindakan`, `catatan` (catatan rahasia bidan, tidak boleh tampil di portal pasien), `updatedAt` (stempel waktu untuk *optimistic locking*).
   - *Relasi*: Memiliki relasi 1-ke-1 opsional ke `AncRecord`, `GeneralExamRecord`, `ImmunizationRecord`, `KbRecord`, serta relasi 1-ke-banyak ke `RecordMedicine` dan `MedicalRecordRevision`.
4. **`MedicalRecordRevision` (`medical_record_revisions`)**:
   - *Fungsi*: Jejak audit perubahan rekam medis ketika bidan melakukan koreksi kunjungan.
   - *Kolom Penting*: `id`, `recordId` (FK ke `MedicalRecord`), `diubahOlehId` (FK ke `Profile`), `diubahPada` (stempel waktu revisi), `alasan` (teks koreksi opsional), `snapshotSebelum` (JSONB rekaman data rekam medis sebelum diedit).
5. **`AncRecord` (`anc_records`)**:
   - *Fungsi*: Detail klinis pemeriksaan kehamilan Antenatal Care.
   - *Kolom Penting*: `recordId` (PK/FK), riwayat skor G-P-A, `hpht` (Hari Pertama Haid Terakhir), `hpl` (Hari Perkiraan Lahir), `usiaKehamilanMinggu`, `beratBadanKg`, `tinggiBadanCm`, `sistolik`, `diastolik`, `lilaCm` (lingkar lengan atas), `tinggiFundusCm`, denyut jantung janin (`djj`), dan status tekanan darah.
6. **`GeneralExamRecord` (`general_exam_records`)**:
   - *Fungsi*: Detail klinis pemeriksaan kesehatan umum non-kebidanan.
   - *Kolom Penting*: `recordId` (PK/FK), `sistolik`, `diastolik`, `beratBadanKg`, suhu tubuh (`suhuC`), `diagnosis`, `terapi`.
7. **`ImmunizationRecord` (`immunization_records`)**:
   - *Fungsi*: Entitas induk catatan imunisasi pasien anak/bayi.
   - *Kolom Penting*: `recordId` (PK/FK), suhu tubuh (`suhuC`), `beratBadanKg`.
8. **`VaccineDose` (`vaccine_doses`)**:
   - *Fungsi*: Rincian satu atau beberapa vaksin yang diberikan dalam satu sesi imunisasi.
   - *Kolom Penting*: `id`, `recordId` (FK ke `ImmunizationRecord`), `jenisVaksin`, `dosisKe`.
9. **`KbRecord` (`kb_records`)**:
   - *Fungsi*: Detail pelayanan program Keluarga Berencana.
   - *Kolom Penting*: `recordId` (PK/FK), `metode` (Suntik 1/3 bulan, Pil, IUD, Implan, Kondom), `statusAkseptor` (`BARU`, `ULANG`, `GANTI_CARA`, `CABUT`), `sistolik`, `diastolik`, `beratBadanKg`, `tanggalKembali` (jadwal kontrol berikutnya).
10. **`PregnancyHistory` (`pregnancy_histories`)**:
    - *Fungsi*: Riwayat kehamilan dan persalinan masa lalu (*obstetric history*) pasien ibu.
    - *Kolom Penting*: `id`, `patientId` (FK), `tahun`, `usiaKehamilanMinggu`, `caraPersalinan` (`NORMAL`, `SECTIO_CAESAREA`, dll.), `penolong` (`BIDAN`, `DOKTER`), komplikasi/masalah, keadaan anak saat lahir, `beratLahirGram`.

### 2.3 Model Logistik & Inventaris Obat
11. **`Medicine` (`medicines`)**:
    - *Fungsi*: Data master katalog obat di apotek PMB.
    - *Kolom Penting*: `id`, `nama`, `satuan` (tablet, botol, ampul, dll.), `stok`, `batasMinimum`, `aktif` (boolean status).
12. **`StockBatch` (`stock_batches`)**:
    - *Fungsi*: Batch stok fisik obat yang masuk ke klinik dengan tanggal kedaluwarsa spesifik.
    - *Kolom Penting*: `id`, `medicineId` (FK), `jumlahAwal`, `jumlahSisa`, `kedaluwarsa` (DateTime acuan FEFO).
13. **`StockMovement` (`stock_movements`)**:
    - *Fungsi*: Buku besar riwayat mutasi stok (kartu stok) pergerakan obat.
    - *Kolom Penting*: `id`, `batchId` (FK), `tipe` (enum: `MASUK`, `KELUAR`), `jumlah`, `alasan` (enum: `STOK_AWAL`, `PEMBELIAN`, `PEMAKAIAN_PASIEN`, `KOREKSI`, `RUSAK_KEDALUWARSA`), `keterangan`, `recordMedicineId` (FK opsional).
14. **`RecordMedicine` (`record_medicines`)**:
    - *Fungsi*: Peresepan obat yang diberikan pada rekam medis kunjungan (ANC / Umum).
    - *Kolom Penting*: `id`, `recordId` (FK), `medicineId` (FK opsional), `namaObat`, `jumlah` (string format dosis, mis. "10 tablet"), `aturanPakai`, `jumlahKeluar` (angka pemotongan stok).

### 2.4 Model Operasional Klinik & Booking
15. **`Appointment` (`appointments`)**:
    - *Fungsi*: Data janji temu / booking kunjungan pasien.
    - *Kolom Penting*: `id`, `patientId` (FK), `jenis` (ANC, UMUM, IMUNISASI, KB), `tanggal` (tanggal janji), `status` (enum: `MENUNGGU`, `DIKONFIRMASI`, `DITOLAK`, `BATAL`, `SELESAI`), `keluhan`, alasan penolakan (`alasanTolak`).
16. **`ClinicSetting` (`clinic_settings`)**:
    - *Fungsi*: Pengaturan tunggal operasional praktik bidan.
    - *Kolom Penting*: `id`, pengaturan operasional praktik, kuota harian, hari buka, dan nomor WhatsApp, `kuotaHarian` (maksimal janji per hari), `hariBuka` (string daftar hari, mis. "1,2,3,4,5,6"), `maksHariBooking` (rentang hari pemesanan ke depan).
17. **`ClinicClosure` (`clinic_closures`)**:
    - *Fungsi*: Daftar tanggal khusus di mana praktik diliburkan/tutup.
    - *Kolom Penting*: `id`, `tanggal` (unique), `keterangan` (alasan libur).

### 2.5 Berkas Migrasi SQL (`prisma/migrations/`)
- `prisma/migrations/20261102_revisi_rekam_medis/migration.sql`: Berkas DDL SQL manual berisi instruksi `ALTER TABLE "medical_records" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;` dan pembuatan tabel `medical_record_revisions` beserta indeks dan foreign key. Skrip ini telah dijalankan manual di Supabase SQL Editor karena repositori belum memiliki baseline migrasi `prisma migrate`.

---

## 3. Berkas Skrip & Titik Masuk Aplikasi

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `scripts/cek-baris.mjs` | Skrip Node.js untuk memindai berkas `.ts`, `.tsx`, `.css` di `src/` guna memastikan batas 300 baris terpenuhi. |
| `src/proxy.ts` | Lapisan terdepan jaringan Next.js 16 (pengganti `middleware.ts`) untuk memeriksa keberadaan klaim sesi dan menyegarkan token kedaluwarsa. |
| `src/app/globals.css` | Token desain Tailwind CSS (warna brand teal `#0F5C55`, paper `#FBF8F3`, radius, tinggi header mobile 56px, font IBM Plex Sans). |
| `src/app/layout.tsx` | Tata letak akar (*root layout*) HTML dokumen, penyedia font IBM Plex Sans via `@fontsource`, dan metadata judul aplikasi. |
| `src/app/page.tsx` | Halaman landing publik pengantar PMB Ruswati dengan tombol "Masuk" dan "Buat akun pasien". |
| `src/app/error.tsx` | Komponen penangkap kesalahan tak terduga (*error boundary*) di tingkat root aplikasi. |
| `src/app/not-found.tsx` | Komponen tampilan ramah saat URL yang dituju tidak terdaftar di sistem (*404 Not Found*). |
| `src/app/favicon.ico` | Ikon favorit peramban web (*favicon*) untuk tab peramban PMB Ruswati. |

---

## 4. Seluruh 97 Berkas Logika di `src/lib/`

### 4.1 Autentikasi, Koneksi Database, & Penanganan Galat
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/prisma.ts` | Menginisialisasi *singleton* `PrismaClient` dengan adapter pg (`@prisma/adapter-pg`) dan pool serverless (`DATABASE_POOL_MAX`). |
| `src/lib/auth.ts` | Otorisasi server berbasis peran dari tabel `profiles` dan penentuan pasien aktif via cookie. |
| `src/lib/auth-galat.ts` | Menerjemahkan pesan error mentah Supabase Auth menjadi pesan bahasa Indonesia yang ramah dan aman. |
| `src/lib/galat-db.ts` | Mendeteksi galat koneksi PostgreSQL (P1001, P1002, timeout) agar tidak mengekspos error 500 mentah. |
| `src/lib/galat-prisma.ts` | Memetakan pelanggaran batasan unik Prisma (P2002) seperti NIK, nomor RM, dan nomor HP duplikat ke pesan ramah. |
| `src/lib/supabase/client.ts` | Menginisialisasi klien Supabase browser menggunakan variabel lingkungan publik anonim. |
| `src/lib/supabase/server.ts` | Menginisialisasi klien Supabase server yang membaca dan menulis cookie sesi via Next.js `cookies()`. |

### 4.2 Logika Medis & Kebidanan
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/gpa.ts` | Menghitung format Gravida (kehamilan), Partus (persalinan), dan Abortus (keguguran) pasien ibu. |
| `src/lib/pregnancy.ts` | Menghitung Hari Perkiraan Lahir (HPL) berdasarkan rumus Naegele (+7 hari dengan limpahan bulan) dan usia gestasi. |
| `src/lib/pregnancy-history-utils.ts` | Kamus label bahasa Indonesia dan helper pemformatan untuk riwayat persalinan masa lalu. |
| `src/lib/anthropometry.ts` | Menghitung Indeks Massa Tubuh (IMT = BB / TB²) dan klasifikasi Kurang Energi Kronis (KEK) dari ukuran LiLA (< 23.5 cm). |
| `src/lib/td.ts` | Memvalidasi dan mengevaluasi tekanan darah sistolik dan diastolik terhadap kategori klinis. |
| `src/lib/usia.ts` | Menghitung usia kronologis presisi dalam tahun, bulan, dan hari dari tanggal lahir. |
| `src/lib/kategori-umur.ts` | Sumber tunggal penentuan kelompok umur: Balita (<5 thn), Anak (5–<12), Remaja (12–<18), Dewasa (18–<60), Lansia (>=60). |
| `src/lib/kb.ts` | Kamus daftar metode kontrasepsi resmi dan penentuan jadwal kunjungan kontrol ulang KB. |
| `src/lib/kelayakan.ts` | Memeriksa kelayakan medis pasien terhadap jenis pelayanan (ANC hanya wanita, imunisasi usia anak, batas usia KB). |
| `src/lib/vaksin.ts` | Kamus daftar vaksin imunisasi dasar lengkap dan pengulangan dosis yang berlaku di klinik. |

### 4.3 Logika Inventaris Stok & Obat
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/stok.ts` | Sumber tunggal penentuan status stok obat (Aman, Menipis, Habis, Kedaluwarsa) berbasis batch aktif. |
| `src/lib/alasan-stok.ts` | Memformat kode enum alasan mutasi stok menjadi label ramah pengguna (Pembelian, Resep Pasien, Koreksi, dll.). |
| `src/lib/cari-obat.ts` | Logika pencarian obat cepat (*fuzzy matching*) dan pemisahan teks penyorot (*highlighting*). |
| `src/lib/kartu-stok.ts` | Menghitung saldo berjalan (*running balance*) kartu stok obat dari urutan mutasi masuk dan keluar. |
| `src/lib/kunjungan-obat.ts` | Menentukan jenis kunjungan mana saja yang mengaktifkan peresepan obat dari inventaris (ANC dan Umum). |
| `src/lib/obat/nama.ts` | Membersihkan dan menstandarisasi format penamaan obat saat pendaftaran atau koreksi nama obat. |
| `src/lib/obat/pengurangan-stok.ts` | Menghitung kuantitas stok yang wajib dikurangi berdasarkan satuan resep dan satuan stok obat. |

### 4.4 Logika Booking, Jadwal, & Operasional Klinik
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/booking/aturan.ts` | Menerapkan seluruh aturan janji temu: batas rentang booking, hari buka, kuota harian, dan mesin status janji temu. |
| `src/lib/booking/types.ts` | Definisi tipe data TypeScript untuk alur pemesanan janji temu dan pengaturan rentang tanggal. |
| `src/lib/jadwal-minggu.ts` | Memetakan jadwal operasional mingguan klinik menjadi representasi visual kalender kerja. |
| `src/lib/identitas-praktik.ts` | Mengambil dan memformat data identitas resmi klinik (nama bidan, SIPB, kontak) dari `ClinicSetting`. |

### 4.5 Utilitas Format, Navigasi, & Waktu
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/waktu-wib.ts` | Logika penentuan sapaan, tanggal lengkap, dan validasi rentang waktu berbasis zona waktu `Asia/Jakarta` via `Intl.DateTimeFormat`. |
| `src/lib/format.ts` | Helper format angka, teks kapitalisasi, dan string umum aplikasi. |
| `src/lib/tanggal.ts` | Helper pemformatan tanggal ramah Indonesia (contoh: "Senin, 2 November 2026") dan konversi UTC ke string YMD. |
| `src/lib/nomor-rm.ts` | Menghasilkan nomor rekam medis berformat standar (`RM-XXXXXX`) dari nomor urut integer `rmSeq`. |
| `src/lib/navigasi.ts` | Definisi daftar menu navigasi utama bidan dan pasien serta pengelola parameter URL `kembali` (*BackLink* aman). |
| `src/lib/paginasi.ts` | Logika pembagian halaman data (aturan 10 baris atau 5 kartu) dan perhitungan offset SQL. |
| `src/lib/periode.ts` | Menghitung rentang tanggal awal dan akhir berdasarkan pilihan periode (bulan ini, bulan lalu, rentang kustom). |
| `src/lib/periode-label.ts` | Menghasilkan label teks periode laporan yang rapi (contoh: "Oktober 2026"). |
| `src/lib/csv.ts` | Utilitas generator data tabular CSV ter-encoding UTF-8 untuk ekspor mutasi stok. |
| `src/lib/draft.ts` | Penyimpan draf formulir lokal sementara di `localStorage` agar isian tidak hilang saat tidak sengaja tertutup. |
| `src/lib/kunjungan-summary.ts` | Membuat ringkasan teks 1 baris dari rekam medis (mis. "UK 24 mgg • TD 120/80 • 2 obat") untuk register dan timeline. |
| `src/lib/riwayat-kelompok.ts` | Mengelompokkan daftar rekam medis pasien berdasarkan bulan dan tahun untuk tampilan timeline vertikal. |

### 4.6 Skema Validasi Zod (`src/lib/validation/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/validation/helpers.ts` | Kumpulan helper Zod dasar: pembersih spasi string, tanggal opsional, angka non-negatif. |
| `src/lib/validation/auth.ts` | Skema validasi login, pendaftaran akun, lupa kata sandi, dan atur ulang kata sandi. |
| `src/lib/validation/patient.ts` | Skema validasi data identitas pasien (NIK, nama, tanggal lahir, kontak, orang tua). |
| `src/lib/validation/anc.ts` | Skema validasi 4 langkah pemeriksaan kehamilan ANC (tanda vital, kehamilan, obat, tinjauan). |
| `src/lib/validation/umum.ts` | Skema validasi pemeriksaan fisik, keluhan, diagnosis, dan terapi pasien umum. |
| `src/lib/validation/imunisasi.ts` | Skema validasi suhu tubuh, berat badan, dan array dosis vaksin imunisasi. |
| `src/lib/validation/kb.ts` | Skema validasi metode KB, status akseptor, dan tanggal kontrol kembali. |
| `src/lib/validation/obat.ts` | Skema validasi data master obat (nama, satuan, kategori, stok minimal). |
| `src/lib/validation/stok.ts` | Skema validasi penerimaan batch obat baru dan koreksi stok manual. |
| `src/lib/validation/obat-diberikan.ts` | Skema validasi daftar obat yang diresepkan dan pengurangan kuantitas stoknya. |
| `src/lib/validation/janji.ts` | Skema validasi input pemesanan janji temu pasien dan alasan pembatalan/penolakan. |
| `src/lib/validation/pengaturan.ts` | Skema validasi identitas klinik, kuota harian, hari buka, dan penutupan tanggal libur. |
| `src/lib/validation/riwayat-kehamilan.ts` | Skema validasi pencatatan riwayat persalinan masa lalu pasien ibu. |
| `src/lib/validation/pemetaan-galat.ts` | Mengubah objek galat Zod menjadi pemetaan pesan ramah per nama kolom (*field error*). |

### 4.7 Kueri Basis Data Server (`src/lib/queries/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/queries/beranda.ts` | Mengambil data statistik beranda bidan: kunjungan hari ini, janji menunggu, dan obat menipis. |
| `src/lib/queries/perlu-perhatian.ts` | Menghitung janji temu butuh konfirmasi dan stok obat kedaluwarsa/menipis untuk panel perhatian. |
| `src/lib/queries/kunjungan.ts` | Mengambil daftar register kunjungan dengan filter tanggal, jenis pelayanan, umur, dan kata kunci. |
| `src/lib/queries/kunjungan-raw.ts` | Eksekusi kueri agregat performa tinggi menggunakan kueri terparameter `Prisma.sql` untuk register kunjungan. |
| `src/lib/queries/pasien-detail.ts` | Mengambil data lengkap satu pasien beserta riwayat seluruh kunjungannya. |
| `src/lib/queries/pasien-riwayat.ts` | Mengambil rekam medis kunjungan spesifik pasien untuk tampilan riwayat ringkas. |
| `src/lib/queries/pasien-portal.ts` | Mengambil data profil pasien yang login di portal pasien dengan filter ketat `userId`. |
| `src/lib/queries/akun-pasien.ts` | Mengelola penautan akun portal, pemutusan tautan, dan penghapusan login pasien oleh bidan. |
| `src/lib/queries/booking.ts` | Mengelola transaksi pembuatan janji temu pasien dengan kunci transaksi PostgreSQL `pg_advisory_xact_lock`. |
| `src/lib/queries/booking-ketersediaan.ts` | Memeriksa ketersediaan kuota janji pada tanggal tertentu untuk interaksi kalender. |
| `src/lib/queries/jadwal.ts` | Mengambil dan memperbarui status janji temu (konfirmasi, tolak, selesai, batal) oleh bidan. |
| `src/lib/queries/jadwal-kontrol.ts` | Mengambil daftar jadwal kontrol kembali pasien (KB dan ANC) yang jatuh tempo dalam waktu dekat. |
| `src/lib/queries/jadwal-minggu.ts` | Mengambil rekap janji temu satu minggu penuh untuk tampilan grid kalender bidan. |
| `src/lib/queries/obat.ts` | Mengambil katalog obat dengan filter kategori, status aktif, dan stok tersedia. |
| `src/lib/queries/obat-aktif.ts` | Mengambil daftar obat aktif dengan stok > 0 untuk opsi dropdown peresepan obat kunjungan. |
| `src/lib/queries/obat-sering.ts` | Mengambil daftar ID obat yang paling sering diresepkan klinik untuk tombol pintasan cepat. |
| `src/lib/queries/obat-diberikan.ts` | Satu jalur tunggal penyimpanan obat kunjungan, validasi FEFO, pengurangan stok batch, dan mutasi. |
| `src/lib/queries/stok.ts` | Fungsi atomik pengeluaran stok batch secara FEFO secara FEFO dan penambahan stok masuk. |
| `src/lib/queries/batch-obat.ts` | Mengambil daftar rincian batch aktif dan kedaluwarsa milik satu obat tertentu. |
| `src/lib/queries/kartu-stok.ts` | Mengambil daftar mutasi masuk dan keluar satu obat untuk penyusunan kartu stok. |
| `src/lib/queries/pergerakan-stok.ts` | Mengambil log pergerakan stok seluruh obat di klinik dengan filter jenis mutasi. |
| `src/lib/queries/pengaturan.ts` | Mengambil dan memperbarui konfigurasi klinik serta pengelolaan tanggal libur operasional. |
| `src/lib/queries/riwayat.ts` | Mengambil riwayat kunjungan spesifik dari portal pasien (hanya data milik pasien yang login). |
| `src/lib/queries/edit-kunjungan.ts` | Titik masuk utama query edit kunjungan dan kelas galat konkurensi `DataSudahBerubahError`. |
| `src/lib/queries/edit-kunjungan-types.ts` | Tipe data parameter input untuk transaksi edit kunjungan klinis. |
| `src/lib/queries/edit-kunjungan-anc-umum.ts` | Transaksi edit kunjungan ANC dan Umum dengan pemeriksaan `updatedAt` dan koreksi stok. |
| `src/lib/queries/edit-kunjungan-kb-imunisasi.ts` | Transaksi edit kunjungan KB dan Imunisasi dengan sinkronisasi batch vaksin. |
| `src/lib/queries/koreksi-stok-kunjungan.ts` | Menghitung selisih obat lama vs baru, mengembalikan batch asal (LIFO), dan mengeluarkan tambahan (FEFO). |
| `src/lib/queries/revisi-kunjungan.ts` | Mengambil snapshot data rekam medis, membandingkan perubahan, dan mencatat `MedicalRecordRevision`. |

### 4.8 Sistem Laporan & Ekspor (`src/lib/laporan/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/lib/laporan/registry.ts` | Pendaftaran pusat (*central registry*) 9 jenis laporan resmi klinik. |
| `src/lib/laporan/types.ts` | Definisi antarmuka TypeScript untuk skema laporan, konfigurasi kolom, dan filter periode. |
| `src/lib/laporan/periode.ts` | Menghitung rentang tanggal acuan data laporan bulanan atau kustom. |
| `src/lib/laporan/pdf.ts` | Generator berkas PDF serverless menggunakan `jspdf` dan `jspdf-autotable` dengan kop, header berulang, dan tanda tangan. |
| `src/lib/laporan/excel.ts` | Generator berkas lembar kerja Excel `.xlsx` menggunakan `exceljs` dengan pewarnaan brand teal dan format angka rapi. |
| `src/lib/laporan/definisi/kunjungan-bulanan.ts` | Definisi laporan agregat kunjungan bulanan klinik (jumlah baru/lama per layanan). |
| `src/lib/laporan/definisi/anc.ts` | Definisi laporan register pemeriksaan kehamilan Antenatal Care. |
| `src/lib/laporan/definisi/umum.ts` | Definisi laporan register pelayanan kesehatan umum dan diagnosa. |
| `src/lib/laporan/definisi/imunisasi.ts` | Definisi laporan register pemberian imunisasi bayi dan balita. |
| `src/lib/laporan/definisi/kb.ts` | Definisi laporan register pelayanan kontrasepsi dan jadwal kontrol KB. |
| `src/lib/laporan/definisi/pasien.ts` | Definisi laporan data induk pasien dan demografi. |
| `src/lib/laporan/definisi/janji.ts` | Definisi laporan riwayat pemesanan janji temu dan status konfirmasinya. |
| `src/lib/laporan/definisi/stok-obat.ts` | Definisi laporan inventaris ketersediaan stok obat dan status kadaluwarsa. |
| `src/lib/laporan/definisi/mutasi-obat.ts` | Definisi laporan pergerakan logistik masuk dan keluar obat klinik. |

