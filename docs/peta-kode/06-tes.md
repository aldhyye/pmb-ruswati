# Peta Kode SIM PMB Ruswati — Dokumen 06: Strategi Pengujian Otomatis (src/**/__tests__/)

Dokumen ini mendokumentasikan suite pengujian otomatis (*unit tests & integration tests*) berbasis **Vitest** yang menjaga keandalan, keamanan medis, dan integritas data pada SIM PMB Ruswati.

---

## 1. Ringkasan Hasil & Cara Menjalankan Tes

### 1.1 Statistik Suite Pengujian
Pengujian dijalankan murni di memori (*in-memory*) menggunakan teknik *mocking* untuk lapisan jaringan dan basis data, sehingga **sama sekali tidak menulis ke database sungguhan**:
* **Total Berkas Pengujian**: **83 berkas tes** (`.test.ts` dan `.test.tsx`):
  - `src/lib/`: **71 berkas tes** (logika medis, kueri database, autentikasi, booking, laporan, validasi)
  - `src/components/`: **10 berkas tes** (komponen UI, penjaga guard test, form wizard, Turnstile)
  - `src/app/`: **2 berkas tes** (1 pada subkomponen jadwal bidan, 1 pada subkomponen keluarga pasien)
* **Total Kasus Uji**: **613 tes lulus** (0 gagal)
* **Waktu Eksekusi**: ~5.9 detik

### 1.2 Cara Menjalankan Pengujian
Perintah terminal yang digunakan untuk menjalankan suite pengujian:
```bash
# Menjalankan seluruh tes sekali jalan
npm test

# Atau menggunakan perintah vitest langsung
npx vitest run

# Menjalankan satu berkas tes tertentu
npx vitest run src/lib/__tests__/edit-kunjungan.test.ts
```

---

## 2. Seluruh 83 Berkas Pengujian Berdasarkan Domain

### 2.1 Keamanan, Autentikasi, & Akses Portal Pasien (11 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/__tests__/auth-pasien.test.ts` | Menguji helper `requirePasien()` dan `requirePasienTertaut()`. Memastikan pengguna tanpa peran PASIEN ditolak dan pengguna tanpa profil diarahkan ke pembersih sesi. |
| `src/lib/__tests__/auth-pasien-hardening.test.ts` | Menguji pengerasan Prompt 20b: memastikan sinkronisasi email profil tidak pernah menggagalkan otorisasi dan pemutusan sesi profil null membersihkan cookie. |
| `src/lib/__tests__/auth-callback-redirect.test.ts` | Menguji fungsi `sanitasiRedirectPath()`. Memastikan serangan Open Redirect (seperti `//evil.com`, `/\evil.com`, skema absolut `https://`, karakter kontrol) digagalkan dan dialihkan ke path aman `/`. |
| `src/lib/__tests__/auth-galat.test.ts` | Menguji pemetaan galat Supabase Auth. Memastikan pesan galat kredensial dibuat seragam (*"Email atau kata sandi salah."*) untuk mencegah serangan *user enumeration*. |
| `src/lib/__tests__/auth-lupa-sandi.test.ts` | Menguji alur pemulihan kata sandi (lupa sandi) memberikan tanggapan netral dan pembatasan frekuensi pengiriman email. |
| `src/lib/__tests__/auth-cache.test.ts` | Menguji cache pembacaan profil pengguna pada siklus request per tayangan agar tidak terjadi pemanggilan database berulang. |
| `src/lib/__tests__/proxy-refresh.test.ts` | Menguji perilaku `src/proxy.ts`: token valid diteruskan tanpa beban jaringan, token kedaluwarsa di-refresh via `getClaims()`, dan rute publik dilewati langsung. |
| `src/lib/__tests__/kelola-akun-pasien.test.ts` | Menguji aturan hak akses akun: pasien dilarang memutus tautan/menghapus akun, bidan dilarang menghapus akun sesama bidan, dan penghapusan akun tidak pernah menghapus rekam medis pasien. |
| `src/lib/__tests__/portal-idor-guard.test.ts` | Menguji pencegahan celah IDOR (*Insecure Direct Object Reference*): permintaan rekam medis milik pasien lain wajib menghasilkan `notFound()` (HTTP 404). |
| `src/lib/__tests__/pemilih-keluarga-guard.test.ts` | Menguji validasi pergantian pasien aktif: cookie `pasien_aktif_id` wajib milik `user.id` yang sedang login dan berstatus aktif. |
| `src/components/ui/__tests__/turnstile-auth-real-path.test.tsx` | Menguji integrasi Cloudflare Turnstile CAPTCHA pada form autentikasi. |

---

### 2.2 Integritas Rekam Medis & Edit Kunjungan Bidan (15 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/__tests__/edit-kunjungan.test.ts` | Menguji transaksi edit rekam medis: deteksi tanpa perubahan (tidak membuat revisi kosong), pembuatan snapshot audit `MedicalRecordRevision`, dan lemparan `DataSudahBerubahError` saat `updatedAt` tidak cocok. |
| `src/lib/__tests__/koreksi-stok-kunjungan.test.ts` | Menguji rekonsiliasi stok saat kunjungan diedit: pengembalian stok ke batch semula (LIFO) saat obat dikurangi, pengeluaran FEFO saat obat ditambah, dan rollback jika stok kurang. |
| `src/lib/__tests__/anc-validation.test.ts` | Menguji validasi form kehamilan ANC: tensi sistolik/diastolik, rentang LiLA, berat badan, TFU, dan tanggal HPHT. |
| `src/lib/__tests__/umum-validation.test.ts` | Menguji validasi form pemeriksaan umum: keluhan utama, tanda vital, diagnosis, dan terapi. |
| `src/lib/__tests__/kb-validation.test.ts` | Menguji validasi form KB: metode kontrasepsi, status akseptor, dan penentuan tanggal kontrol kembali. |
| `src/lib/__tests__/imunisasi-validation.test.ts` | Menguji validasi form imunisasi: suhu tubuh normal/demam, nama vaksin resmi, nomor batch vaksin, dan urutan dosis. |
| `src/lib/__tests__/anc-umum-schema-guard.test.ts` | Menguji konsistensi skema input antara form klien dan validasi server untuk kunjungan ANC dan Umum. |
| `src/lib/__tests__/patient-validation.test.ts` | Menguji validasi identitas pasien (NIK 16 digit, nama lengkap, tanggal lahir tidak di masa depan, nomor HP). |
| `src/lib/__tests__/kunjungan.test.ts` | Menguji kueri filter tanggal dan jenis layanan pada register rekam medis. |
| `src/lib/queries/__tests__/kunjungan.test.ts` | Menguji kueri pengambilan register kunjungan dengan filter tanggal dan jenis pelayanan. |
| `src/lib/queries/__tests__/kunjungan-raw.test.ts` | Menguji keamanan kueri mentah SQL terparameter (`Prisma.sql`) agar kebal dari celah SQL Injection. |
| `src/components/patient/__tests__/anc-form-guard.test.tsx` | Menguji pengiriman form ANC dengan isian minimal wajib lolos validasi. |
| `src/components/patient/__tests__/umum-form-guard.test.tsx` | Menguji pengiriman form Umum dengan isian minimal wajib lolos validasi. |
| `src/components/patient/__tests__/jalur-nyata-anc.test.tsx` | Menguji jalur nyata pengiriman data form ANC dari komponen hingga eksekusi kueri transaksi. |
| `src/components/patient/__tests__/jalur-nyata-umum.test.tsx` | Menguji jalur nyata pengiriman data form Umum dari komponen hingga eksekusi kueri transaksi. |

---

### 2.3 Inventaris Logistik & Pengeluaran Stok FEFO (12 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/__tests__/stok.test.ts` | Menguji fungsi `statusStok()` dan `hitungStokTersedia()`: memastikan obat kedaluwarsa dikeluarkan dari perhitungan stok tersedia dan penentuan status Aman/Menipis/Habis akurat. |
| `src/lib/__tests__/stok-queries.test.ts` | Menguji kueri transaksi pengeluaran stok FEFO (`keluarkanStok`): batch dengan tanggal kedaluwarsa terdekat dipotong terlebih dahulu. |
| `src/lib/queries/__tests__/obat-diberikan.test.ts` | Menguji fungsi tunggal `simpanObatDiberikan()`: pemisahan obat apotek vs obat bebas, validasi ketersediaan, pemotongan FEFO, dan pencatatan `StockMovement`. |
| `src/lib/obat/__tests__/pengurangan-stok.test.ts` | Menguji algoritma perhitungan pengurangan stok berdasarkan perbedaan satuan resep (mis. strip vs tablet). |
| `src/lib/__tests__/kartu-stok.test.ts` | Menguji integritas perhitungan saldo berjalan (*running balance*) pada kartu stok pergerakan obat. |
| `src/lib/__tests__/obat-sering.test.ts` | Menguji penghitungan frekuensi peresepan obat untuk rekomendasi pintasan obat. |
| `src/lib/__tests__/cari-obat.test.ts` | Menguji algoritma pencarian obat fuzzy dan pemisahan penyorotan teks (*highlight*). |
| `src/lib/obat/__tests__/nama.test.ts` | Menguji pembersihan dan standarisasi penamaan obat master. |
| `src/lib/__tests__/obat-diberikan-validation.test.ts` | Menguji skema Zod baris obat yang diberikan pada resep kunjungan. |
| `src/components/obat-diberikan/__tests__/validasi-obat-input.test.ts` | Menguji validasi form panel input obat (angka kuantitas > 0, stok cukup, satuan terisi). |
| `src/lib/__tests__/status-aktif-nonaktif.test.ts` | Menguji status aktif dan nonaktif pada entitas obat dan pasien. |
| `src/lib/__tests__/draft.test.ts` | Menguji penyimpanan draf formulir lokal sementara di localStorage agar isian tidak hilang saat tidak sengaja tertutup. |

---

### 2.4 Operasional Booking Janji & Konkurensi Jadwal (8 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/booking/__tests__/aturan.test.ts` | Menguji seluruh aturan bisnis booking: rentang H+1 s.d. H+maks, hari buka operasional, hari libur praktik, dan mesin transisi status janji (`transisiStatus`). |
| `src/lib/queries/__tests__/booking.test.ts` | Menguji penguncian transaksi PostgreSQL `pg_advisory_xact_lock` untuk mencegah kuota booking terlewati saat beberapa pasien mendaftar di detik yang sama. |
| `src/lib/__tests__/portal-booking-onboarding-guard.test.ts` | Menguji batasan booking: maksimal 1 janji per hari, maksimal 3 janji aktif mendatang, dan aturan pembatalan janji sebelum hari-H. |
| `src/lib/__tests__/portal-real-path-booking.test.ts` | Menguji alur nyata pendaftaran booking dari portal pasien dan validasi kelayakan medis (ANC hanya wanita, batasan usia imunisasi). |
| `src/lib/__tests__/jadwal-redesign.test.ts` | Menguji alur penjadwalan kontrol dan penanganan filter jadwal bidan. |
| `src/lib/__tests__/jadwal-redesign-13e.test.ts` | Menguji perbaikan tata letak jadwal praktik dan penanganan navigasi tanggal jadwal. |
| `src/app/bidan/jadwal/_components/__tests__/jadwal-responsive-render.test.tsx` | Menguji responsivitas komponen daftar janji temu bidan pada layar mobile dan desktop. |
| `src/app/pasien/keluarga/_components/__tests__/form-tambah-anggota.test.tsx` | Menguji validasi penambahan anggota keluarga baru pada portal pasien. |

---

### 2.5 Logika Medis Kebidanan & Kesehatan (10 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/__tests__/pregnancy.test.ts` | Menguji keakuratan rumus Naegele: perhitungan Hari Perkiraan Lahir (HPL) dari tanggal HPHT dan konversi usia kehamilan minggu. |
| `src/lib/__tests__/pregnancy-history.test.ts` | Menguji validasi dan pemformatan data riwayat kehamilan dan persalinan masa lalu. |
| `src/lib/__tests__/gpa.test.ts` | Menguji perhitungan skor obstetri Gravida, Partus, dan Abortus dari riwayat kehamilan pasien. |
| `src/lib/__tests__/anthropometry.test.ts` | Menguji perhitungan Indeks Massa Tubuh (IMT = BB / TB²) dan klasifikasi Kurang Energi Kronis (KEK) dari ukuran LiLA (< 23.5 cm). |
| `src/lib/__tests__/td.test.ts` | Menguji pemformatan dan validasi rentang tensi darah sistolik/diastolik. |
| `src/lib/__tests__/usia.test.ts` | Menguji perhitungan usia kronologis dalam tahun, bulan, dan hari dari tanggal lahir. |
| `src/lib/__tests__/kategori-umur.test.ts` | Menguji sumber tunggal kategori umur: Balita (<5), Anak (5–<12), Remaja (12–<18), Dewasa (18–<60), Lansia (>=60). |
| `src/lib/__tests__/kb.test.ts` | Menguji perhitungan tanggal kontrol ulang berdasarkan metode kontrasepsi yang dipilih. |
| `src/lib/__tests__/kelayakan.test.ts` | Menguji aturan kelayakan klinis pasien terhadap jenis layanan rekam medis. |
| `src/lib/__tests__/nomor-rm.test.ts` | Menguji standarisasi pemformatan nomor rekam medis `RM-XXXXXX`. |

---

### 2.6 Sistem Laporan & Utilitas (14 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/laporan/__tests__/registry.test.ts` | Menguji keberadaan dan konfigurasi kolom seluruh 9 jenis laporan resmi klinik. |
| `src/lib/laporan/__tests__/ekspor-validation.test.ts` | Menguji validasi parameter query ekspor laporan dan penolakan jika melebihi batas 5.000 baris. |
| `src/lib/laporan/__tests__/pdf-excel.test.ts` | Menguji pembuatan dokumen PDF (`jspdf`) dan Excel (`exceljs`) menghasilkan buffer biner yang sah tanpa galat memori. |
| `src/lib/laporan/__tests__/kunjungan-agregasi.test.ts` | Menguji keakuratan agregasi jumlah pasien baru vs lama per kategori layanan pada Laporan Kunjungan Bulanan. |
| `src/lib/laporan/__tests__/periode.test.ts` | Menguji penentuan rentang tanggal awal dan akhir periode laporan bulanan dan kustom. |
| `src/lib/laporan/__tests__/identitas-laporan.test.ts` | Menguji pembacaan kop resmi klinik pada dokumen laporan ekspor. |
| `src/lib/__tests__/periode.test.ts` | Menguji helper rentang tanggal periode laporan. |
| `src/lib/__tests__/periode-label.test.ts` | Menguji pemformatan teks label periode laporan bahasa Indonesia. |
| `src/lib/__tests__/csv.test.ts` | Menguji generator teks CSV untuk kartu stok obat. |
| `src/lib/__tests__/tanggal.test.ts` | Menguji pemformatan tanggal ramah Indonesia dan konversi format UTC YMD. |
| `src/lib/__tests__/waktu-wib.test.ts` | Menguji fungsi penentuan sapaan, tanggal lengkap, dan rentang waktu berbasis zona `Asia/Jakarta`. |
| `src/lib/__tests__/paginasi.test.ts` | Menguji perhitungan offset dan limit paginasi database. |
| `src/lib/__tests__/navigasi.test.ts` | Menguji sanitasi parameter URL kembali (*BackLink* aman). |
| `src/lib/validation/__tests__/pengaturan.test.ts` | Menguji validasi pengaturan kuota dan hari operasional klinik. |

---

### 2.7 Penjaga Standar Desain, Kueri, & UI Guard Tests (13 Berkas)
| Berkas Tes | Apa yang Diuji & Mengapa Sangat Penting |
|---|---|
| `src/lib/__tests__/responsif-guard.test.ts` | Memindai seluruh berkas `.tsx`: melarang pemakaian `font-bold` (karena hanya font bobot 400/500/600 yang dipaketkan), melarang target sentuh di bawah 44px (`min-h-8/9/10`), memastikan Toast berada dalam alur dokumen, dan memastikan tidak ada elemen fixed yang menutupi konten di layar HP. |
| `src/lib/__tests__/date-field-guard.test.ts` | Memastikan seluruh masukan tanggal di aplikasi menggunakan komponen terstandarisasi `<DateField>` dan melarang penggunaan `<input type="date">` mentah. |
| `src/lib/__tests__/prisma-pool.test.ts` | Memastikan konfigurasi koneksi pool Prisma singleton dan pembatasan `DATABASE_POOL_MAX` berjalan aman untuk lingkungan serverless. |
| `src/lib/__tests__/galat-db.test.ts` | Menguji deteksi kode galat koneksi database PostgreSQL (P1001, P1002, timeout). |
| `src/lib/__tests__/galat-prisma.test.ts` | Menguji pemetaan galat constraint Prisma P2002 ke pesan bahasa Indonesia yang ramah. |
| `src/lib/queries/__tests__/akun-pasien.test.ts` | Menguji transaksi penautan akun, pemutusan tautan, dan penghapusan login pasien. |
| `src/lib/queries/__tests__/pasien-keluarga-bidan.test.ts` | Menguji kueri pengambilan anggota keluarga pasien dari sudut pandang bidan. |
| `src/lib/queries/__tests__/perlu-perhatian.test.ts` | Menguji kueri peringatan stok obat kedaluwarsa dan janji menunggu konfirmasi. |
| `src/lib/validation/__tests__/pemetaan-galat.test.ts` | Menguji pemetaan galat Zod menjadi record error per field. |
| `src/components/navigation/__tests__/bidan-header-mobile.test.tsx` | Menguji aksesibilitas panel menu navigasi mobile bidan (dapat ditutup via tombol silang, tombol Escape, dan backdrop). |
| `src/components/navigation/__tests__/pemilih-pasien-aktif-ui.test.tsx` | Menguji antarmuka pemilih anggota keluarga aktif pada header portal pasien. |
| `src/components/list/__tests__/data-panel-filters.test.tsx` | Menguji interaksi filter popover dan chip filter aktif pada panel data. |
| `src/components/patient/__tests__/pemetaan-galat-bersarang-ui.test.tsx` | Menguji pemetaan galat bersarang Zod pada formulir pasien. |
