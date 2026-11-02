# Peta Kode SIM PMB Ruswati — Dokumen 03: Portal Pasien dan Autentikasi (src/app/pasien/, src/app/(auth)/, & src/app/auth/)

Dokumen ini mendokumentasikan modul portal pasien (`src/app/pasien/`), modul autentikasi publik (`src/app/(auth)/`), dan penanganan sesi Supabase (`src/app/auth/`).

---

## 1. Modul Autentikasi Publik (`src/app/(auth)/`)

Grup rute `(auth)` menyediakan antarmuka masuk, pendaftaran akun portal pasien, dan pemulihan kata sandi tanpa menampilkan elemen navigasi sidebar atau navbar.

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/(auth)/masuk/page.tsx` | Halaman login pengguna dengan widget Cloudflare Turnstile, input email dan kata sandi, serta pesan galat seragam. |
| `src/app/(auth)/masuk/actions.ts` | Server Action login: memvalidasi masukan form dan CAPTCHA, autentikasi Supabase, memeriksa peran pengguna di basis data, dan mengalihkan ke dashboard sesuai peran. |
| `src/app/(auth)/daftar/page.tsx` | Halaman pendaftaran mandiri akun portal pasien dengan verifikasi CAPTCHA. |
| `src/app/(auth)/daftar/actions.ts` | Server Action pendaftaran: mendaftarkan akun baru ke Supabase Auth dan otomatis mengunci peran sebagai pasien di tabel profil basis data. |
| `src/app/(auth)/lupa-sandi/page.tsx` | Halaman permintaan tautan reset kata sandi dengan pesan konfirmasi netral dan pembatasan frekuensi kirim ulang 60 detik. |
| `src/app/(auth)/lupa-sandi/actions.ts` | Server Action pengiriman email pemulihan kata sandi melalui Supabase Auth dengan rute callback khusus. |
| `src/app/(auth)/lupa-sandi/_components/form-lupa-sandi.tsx` | Formulir input email pemulihan dengan integrasi widget CAPTCHA dan tombol hitung mundur. |
| `src/app/(auth)/atur-ulang-sandi/page.tsx` | Halaman penetapan kata sandi baru yang mewajibkan adanya sesi pemulihan aktif dari tautan email. |
| `src/app/(auth)/atur-ulang-sandi/actions.ts` | Server Action pembaruan kata sandi baru ke Supabase Auth. |
| `src/app/(auth)/atur-ulang-sandi/_components/form-atur-ulang-sandi.tsx` | Formulir input kata sandi baru dan konfirmasi kata sandi dengan validasi kekuatan sandi. |

---

## 2. Penanganan Sesi & Callback Supabase (`src/app/auth/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/auth/callback/route.ts` | Route Handler GET untuk penukaran kode autentikasi PKCE Supabase dan pembersih sanitasi parameter URL tujuan guna mencegah serangan pengalihan terbuka (*Open Redirect*). |
| `src/app/auth/keluar/route.ts` | Route Handler GET pembersih sesi: memanggil fungsi keluar Supabase untuk membersihkan seluruh cookie sesi saat profil terhapus, lalu mengalihkan ke halaman masuk. |

---

## 3. Modul Portal Pasien (`src/app/pasien/`)

### 3.1 Tata Letak & Beranda Pasien
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/pasien/layout.tsx` | Tata letak induk portal pasien yang memverifikasi peran pengguna, menampilkan header pemilih keluarga, dan bar navigasi bawah. |
| `src/app/pasien/page.tsx` | Halaman beranda portal pasien: menampilkan layar sambutan bila belum ada pasien tertaut, atau dashboard janji aktif. |
| `src/app/pasien/actions.ts` | Server Action untuk pendaftaran mandiri pasien baru dan pergantian pasien aktif pada cookie sesi. |
| `src/app/pasien/loading.tsx` | Kerangka visual animasi pemuatan (*skeleton loading*) beranda portal pasien. |
| `src/app/pasien/error.tsx` | Penangkap galat runtime portal pasien dengan tampilan panel pesan ramah pengguna. |
| `src/app/pasien/_components/dashboard-pasien-view.tsx` | Tampilan dashboard beranda pasien tertaut: kartu janji temu mendatang, riwayat periksa terakhir, dan pintasan pemesanan janji. |
| `src/app/pasien/_components/onboarding-view.tsx` | Tampilan sambutan bagi pasien baru yang belum memiliki rekam medis untuk mendaftarkan identitas pertamanya. |
| `src/app/pasien/_components/status-nonaktif-alert.tsx` | Banner informasi bila profil pasien aktif sedang dinonaktifkan oleh pihak klinik. |

### 3.2 Pemesanan Janji Temu (`src/app/pasien/janji/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/pasien/janji/page.tsx` | Halaman pemesanan janji temu baru dan daftar janji aktif yang sedang menunggu atau dikonfirmasi. |
| `src/app/pasien/janji/actions.ts` | Server Action pembuatan janji temu dengan kunci transaksi konkurensi basis data dan pembatalan janji mendatang oleh pasien. |
| `src/app/pasien/janji/loading.tsx` | Kerangka loading halaman janji temu pasien. |
| `src/app/pasien/janji/_components/form-buat-janji.tsx` | Formulir bertahap pemesanan janji temu (Langkah 1: Jenis Pelayanan, Langkah 2: Tanggal & Keluhan). |
| `src/app/pasien/janji/_components/step1-pilih-jenis.tsx` | Langkah 1 form booking: pilihan kartu layanan (ANC, Umum, KB, Imunisasi) dengan validasi kelayakan medis. |
| `src/app/pasien/janji/_components/step2-pilih-tanggal.tsx` | Langkah 2 form booking: kalender pemilihan tanggal booking dan isian keluhan pasien. |
| `src/app/pasien/janji/_components/daftar-janji-pasien.tsx` | Daftar kartu janji temu aktif pasien dengan penanda status dan tombol aksi pembatalan janji mendatang. |
| `src/app/pasien/janji/_components/blok-hubungi-praktik.tsx` | Informasi kontak WhatsApp atau telepon resmi klinik jika pasien membutuhkan konsultasi darurat. |

### 3.3 Kelola Anggota Keluarga (`src/app/pasien/keluarga/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/pasien/keluarga/page.tsx` | Halaman manajemen anggota keluarga di bawah satu akun portal (maksimal 6 orang). |
| `src/app/pasien/keluarga/actions.ts` | Server Action pendaftaran anggota keluarga baru dengan pemeriksaan batas maksimal 6 pasien dan deteksi duplikat netral. |
| `src/app/pasien/keluarga/_components/daftar-keluarga-view.tsx` | Daftar kartu seluruh anggota keluarga terdaftar dengan tombol memilih pasien aktif. |
| `src/app/pasien/keluarga/_components/form-tambah-anggota.tsx` | Formulir penambahan anggota keluarga baru (nama, NIK, tanggal lahir, jenis kelamin, hubungan). |
| `src/app/pasien/keluarga/_components/__tests__/form-tambah-anggota.test.tsx` | Pengujian komponen formulir tambah anggota keluarga dan batasan usia balita. |

### 3.4 Profil Akun Pasien (`src/app/pasien/profil/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/pasien/profil/page.tsx` | Halaman pengaturan profil pengguna, ubah kontak, ubah kata sandi, dan permohonan ganti email. |
| `src/app/pasien/profil/actions.ts` | Server Action untuk pembaruan nomor telepon kontak, ubah kata sandi, permohonan ganti email akun, dan keluar sesi pasien. |
| `src/app/pasien/profil/_components/profil-kontak-form.tsx` | Formulir pembaruan nomor telepon dan alamat kontak penanggung jawab akun. |
| `src/app/pasien/profil/_components/form-ubah-password.tsx` | Formulir penggantian kata sandi login dengan validasi kata sandi lama dan baru. |
| `src/app/pasien/profil/_components/form-ganti-email.tsx` | Formulir permohonan penggantian alamat email login akun. |

### 3.5 Riwayat Rekam Medis Pasien (`src/app/pasien/riwayat/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/pasien/riwayat/page.tsx` | Halaman garis waktu riwayat pemeriksaan pasien aktif dengan filter jenis layanan dan tahun. |
| `src/app/pasien/riwayat/loading.tsx` | Kerangka loading garis waktu riwayat pasien. |
| `src/app/pasien/riwayat/_components/riwayat-list-view.tsx` | Garis waktu kronologis kunjungan periksa yang dikelompokkan berdasarkan bulan dan tahun. |
| `src/app/pasien/riwayat/_components/riwayat-filter-bar.tsx` | Bilah penyaring jenis layanan (Semua, ANC, Umum, KB, Imunisasi) pada portal pasien. |
| `src/app/pasien/riwayat/[id]/page.tsx` | Halaman detail satu rekam medis periksa dengan validasi pencegahan IDOR (mengembalikan 404 jika bukan milik pasien aktif) dan menyembunyikan catatan internal bidan. |
| `src/app/pasien/riwayat/[id]/_components/detail-riwayat-view.tsx` | Komponen visual rincian tanda vital, diagnosis awam, dan petunjuk pemakaian obat yang diserahkan. |
