# Peta Kode SIM PMB Ruswati — Dokumen 04: Antarmuka API & Route Handlers (src/app/api/)

Dokumen ini mendokumentasikan titik akhir *Route Handlers* (REST endpoint) yang disediakan aplikasi pada folder `src/app/api/`.

---

## 1. Filosofi Arsitektur API Aplikasi

Mayoritas mutasi formulir dan pengambilan data di SIM PMB Ruswati menggunakan **Next.js Server Actions** dan **React Server Components** (RSC). Route Handlers di folder `src/app/api/` hanya digunakan khusus untuk kebutuhan pengunduhan berkas biner (*file streaming*) yang memerlukan kontrol penuh terhadap *HTTP Response Headers* (`Content-Type`, `Content-Disposition`, dan buffer biner).

---

## 2. Rincian Endpoint Route Handlers

### 2.1 Ekspor Laporan Resmi Klinik (`/api/laporan/ekspor`)

* **Berkas**: `src/app/api/laporan/ekspor/route.ts`
* **Metode HTTP**: `GET`
* **Hak Akses & Otorisasi**:
  - Wajib memiliki peran **`BIDAN`**.
  - Diperiksa ketat di baris awal menggunakan `await requireBidan()`. Jika pengguna tidak memiliki peran bidan, akses ditolak secara otomatis sebelum proses kueri berjalan.
* **Parameter Query String** (divalidasi dengan `eksporQuerySchema` dari `src/lib/laporan/types.ts`):
  - `jenis` (Wajib): Jenis laporan yang didaftarkan di `REGISTRY` (`kunjungan-bulanan`, `anc`, `umum`, `imunisasi`, `kb`, `pasien`, `janji`, `stok-obat`, `mutasi-obat`).
  - `format` (Wajib): Format berkas tujuan (`pdf` atau `xlsx`).
  - `periodeTipe`: Tipe periode (`bulan` atau `kustom`).
  - `bulan`: Format tahun-bulan (`YYYY-MM`).
  - `dari` & `sampai`: Rentang tanggal kustom (`YYYY-MM-DD`).
  - Parameter filter tambahan teknis: `status`, `kategoriUmur`, `tipeStok`.
  > **Catatan Keamanan**: Data medis pasien (nama, diagnosa) dilarang dimasukkan ke dalam query string; query string hanya memuat filter teknis. Data medis diambil langsung di server.

* **Alur Eksekusi & Batas Keamanan**:
  1. Kueri dijalankan secara paralel untuk mengambil data laporan (`def.ambilData`) dan profil resmi klinik (`getClinicSetting`).
  2. **Batas Maksimal 5.000 Baris**: Untuk mencegah beban berlebih memori server (*Out of Memory*) pada lingkungan serverless, sistem membatasi maksimal data yang diekspor adalah 5.000 baris. Jika melebihi batas, API mengembalikan HTTP 400 dengan pesan ramah berbahasa Indonesia:
     *"Jumlah data (X baris) melebihi batas maksimal ekspor (5000 baris). Silakan persempit rentang tanggal atau gunakan filter laporan."*
  3. **Pembuatan PDF (`generateLaporanPdf`)**:
     - Menggunakan pustaka JavaScript murni `jspdf` dan `jspdf-autotable` tanpa browser headless/Chromium.
     - Menyematkan Kop Resmi Praktik dari `ClinicSetting` (Nama PMB, Nama Bidan, SIPB, Alamat, Kontak).
     - Header tabel otomatis berulang pada setiap pergantian halaman (`everyPage`).
     - Footer otomatis mencantumkan nomor halaman *"Halaman X dari Y"* dan waktu cetak WIB.
     - Area tanda tangan bidan resmi di akhir dokumen.
  4. **Pembuatan Excel (`generateLaporanExcel`)**:
     - Menggunakan `exceljs` untuk menghasilkan berkas `.xlsx` bersih (bukan CSV).
     - Header tabel tebal dengan latar belakang hijau teal brand (`#0F5C55`) dan teks putih.
     - Format sel disesuaikan dengan tipe datanya (angka tabular, tanggal Indonesia, persentase).
     - Lebar kolom diatur otomatis (*auto-fit*) agar teks tidak terpotong.
     - Baris total agregat di bagian bawah tabel.

* **Format Header Respons HTTP**:
  - Untuk PDF:
    - `Content-Type: application/pdf`
    - `Content-Disposition: attachment; filename="laporan-[jenis]-[periode].pdf"`
  - Untuk Excel:
    - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
    - `Content-Disposition: attachment; filename="laporan-[jenis]-[periode].xlsx"`

---

### 2.2 Unduh Riwayat Kartu Stok CSV (`/api/kartu-stok/unduh`)

* **Berkas**: `src/app/api/kartu-stok/unduh/route.ts`
* **Metode HTTP**: `GET`
* **Hak Akses & Otorisasi**:
  - Wajib memiliki peran **`BIDAN`** (`await requireBidan()`).
* **Parameter Query String**:
  - `medicineId` / `id` (Opsional): UUID obat tertentu jika ingin mengunduh kartu stok spesifik satu obat, atau dikosongkan untuk pergerakan seluruh obat klinik.
  - `dari` & `sampai`: Rentang tanggal mutasi (`YYYY-MM-DD`).
  - `q`: Kata kunci pencarian nama obat.
  - `tipe`: Filter tipe mutasi (`MASUK` atau `KELUAR`).
  - `alasan`: Filter alasan mutasi (`STOK_AWAL`, `PEMBELIAN`, `PEMAKAIAN_PASIEN`, `KOREKSI`, `RUSAK_KEDALUWARSA`).

* **Alur Eksekusi**:
  1. Mengambil riwayat mutasi dari database melalui `getExportPergerakanStok()` (`src/lib/queries/pergerakan-stok.ts`).
  2. Menghasilkan format teks CSV ber-encoding `UTF-8` melalui fungsi `generateKartuStokCsv()` (`src/lib/csv.ts`).
  3. Menghasilkan nama berkas deskriptif: `kartu-stok-[nama-obat]-[dari]-[sampai].csv`.

* **Format Header Respons HTTP**:
  - `Content-Type: text/csv; charset=utf-8`
  - `Content-Disposition: attachment; filename="kartu-stok-paracetamol-2026-10-01-2026-10-31.csv"`

