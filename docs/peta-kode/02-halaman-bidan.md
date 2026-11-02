# Peta Kode SIM PMB Ruswati — Dokumen 02: Modul Portal Bidan (src/app/bidan/)

Dokumen ini mendokumentasikan secara lengkap seluruh 119 berkas pada modul portal bidan (`src/app/bidan/`). Setiap entri memuat path lengkap, fungsi 1–2 kalimat, fungsi/komponen yang diekspor, dan berkas yang menggunakannya.

---

## 1. Tata Letak Utama & Beranda Bidan

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/layout.tsx` | Tata letak induk portal bidan yang memverifikasi peran BIDAN dan merender sidebar navigasi desktop serta header mobile. |
| `src/app/bidan/page.tsx` | Halaman beranda utama bidan yang memuat metrik ringkasan klinik hari ini, janji menunggu, dan obat perlu perhatian. |
| `src/app/bidan/actions.ts` | Server Action untuk memutus sesi bidan (logout) secara aman ke Supabase Auth. |
| `src/app/bidan/loading.tsx` | Komponen penampil kerangka pemuatan (*skeleton loading*) saat halaman beranda sedang mengambil data. |
| `src/app/bidan/error.tsx` | Komponen penangkap galat runtime pada area beranda bidan menggunakan PanelGalat bersama. |
| `src/app/bidan/_components/beranda-header.tsx` | Header sapaan waktu WIB, nama bidan, dan tanggal hari ini dalam format bahasa Indonesia lengkap. |
| `src/app/bidan/_components/beranda-stats-cards.tsx` | Deretan 4 kartu statistik cepat (kunjungan hari ini, total pasien, janji menunggu konfirmasi, stok perlu perhatian). |
| `src/app/bidan/_components/beranda-kunjungan-panel.tsx` | Panel daftar pasien yang telah berkunjung pada hari ini dengan ringkasan diagnosa/tindakan. |
| `src/app/bidan/_components/beranda-stok-panel.tsx` | Panel daftar obat yang menipis atau mendekati masa kedaluwarsa dengan tautan langsung ke detail obat. |
| `src/app/bidan/_components/bidan-akun-info.tsx` | Komponen ringkas identitas akun bidan login dan tombol logout. |
| `src/app/bidan/_components/panel-error-fallback.tsx` | Komponen fallback visual bila salah satu widget beranda mengalami kegagalan kueri data. |

---

## 2. Modul Data Pasien (`src/app/bidan/pasien/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/pasien/page.tsx` | Halaman daftar seluruh pasien rekam medis dengan kotak pencarian instan dan paginasi 10 baris. |
| `src/app/bidan/pasien/actions.ts` | Server Action untuk pendaftaran pasien baru, ubah identitas demografi, serta aktivasi/penonaktifan pasien. |
| `src/app/bidan/pasien/loading.tsx` | Kerangka loading tabel daftar pasien saat perpindahan halaman atau pencarian. |
| `src/app/bidan/pasien/error.tsx` | Penangkap galat kueri data pasien dengan tombol muat ulang. |
| `src/app/bidan/pasien/baru/page.tsx` | Halaman formulir pendaftaran pasien rekam medis baru di klinik. |
| `src/app/bidan/pasien/[id]/page.tsx` | Halaman detail rekam medis pasien dengan 4 tab: riwayat kunjungan, grafik tumbuh, identitas, dan obstetri. |
| `src/app/bidan/pasien/[id]/ubah/page.tsx` | Halaman formulir pengubahan data demografi dan kontak pasien. |
| `src/app/bidan/pasien/[id]/loading.tsx` | Kerangka loading detail data pasien. |
| `src/app/bidan/pasien/[id]/not-found.tsx` | Tampilan 404 saat ID pasien tidak ditemukan di database. |
| `src/app/bidan/pasien/_components/patient-view.tsx` | Kontainer utama daftar pasien yang menggabungkan bilah pencarian, tabel desktop, dan kartu mobile. |
| `src/app/bidan/pasien/_components/patient-table-desktop.tsx` | Tabel baris data pasien untuk layar desktop (No RM, Nama, NIK, Usia, Kontak, Akun Keluarga). |
| `src/app/bidan/pasien/_components/patient-list-mobile.tsx` | Tampilan kartu data pasien responsif untuk layar HP dengan target sentuh minimal 48px. |
| `src/app/bidan/pasien/_components/pasien-list-more-menu.tsx` | Menu popover tiga titik untuk aksi edit, status aktif, dan buka riwayat kunjungan. |
| `src/app/bidan/pasien/[id]/_components/patient-records-tab.tsx` | Tab garis waktu seluruh rekam medis kunjungan pasien (ANC, Umum, KB, Imunisasi). |
| `src/app/bidan/pasien/[id]/_components/patient-growth-tab.tsx` | Tab grafik visual tren berat badan, tinggi badan, tensi darah, dan lingkar lengan atas pasien. |
| `src/app/bidan/pasien/[id]/_components/patient-identity-tab.tsx` | Tab informasi lengkap identitas demografi, NIK, alamat domisili, dan nama orang tua pasien. |
| `src/app/bidan/pasien/[id]/_components/kartu-akun-portal.tsx` | Kartu informasi status keterikatan pasien dengan akun login portal (email penanggung jawab). |
| `src/app/bidan/pasien/[id]/_components/kartu-keluarga.tsx` | Kartu daftar anggota keluarga lain yang berada dalam satu akun login portal yang sama. |
| `src/app/bidan/pasien/[id]/_components/record-serializer.ts` | Fungsi helper untuk mengubah objek Decimal Prisma kunjungan menjadi tipe data aman serialisasi RSC. |
| `src/app/bidan/pasien/[id]/riwayat-kehamilan/actions.ts` | Server Action untuk menambah dan mengedit catatan riwayat persalinan masa lalu pasien ibu. |

---

## 3. Modul Pelayanan & Entry Rekam Medis Kunjungan

### 3.1 Pilihan Kunjungan & Kunjungan ANC
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/pasien/[id]/kunjungan/baru/page.tsx` | Halaman menu pilihan 4 jenis pelayanan kunjungan baru (ANC, Umum, KB, Imunisasi). |
| `src/app/bidan/pasien/[id]/kunjungan/anc/page.tsx` | Halaman form wizard 4 langkah kunjungan kehamilan Antenatal Care (ANC). |
| `src/app/bidan/pasien/[id]/kunjungan/anc/actions.ts` | Server Action penyimpanan data kunjungan ANC baru. |
| `src/app/bidan/pasien/[id]/kunjungan/anc/save-anc-transaction.ts` | Transaksi atomik Prisma untuk menyimpan rekam medis ANC, menghitung GPA, dan memotong stok obat FEFO. |
| `src/app/bidan/pasien/[id]/kunjungan/anc/parse-draft-histories.ts` | Helper deserialisasi draf riwayat kehamilan lokal. |
| `src/app/bidan/pasien/[id]/kunjungan/anc/sukses/page.tsx` | Halaman konfirmasi sukses simpan kunjungan ANC dengan ringkasan HPL dan obat yang diserahkan. |
| `src/app/bidan/pasien/[id]/kunjungan/anc/loading.tsx` | Kerangka loading halaman kunjungan ANC. |
| `src/app/bidan/pasien/[id]/kunjungan/anc/error.tsx` | Penangkap galat formulir ANC. |

### 3.2 Kunjungan Umum, KB, & Imunisasi
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/pasien/[id]/kunjungan/umum/page.tsx` | Halaman formulir pemeriksaan kesehatan umum dan keluhan klinis. |
| `src/app/bidan/pasien/[id]/kunjungan/umum/actions.ts` | Server Action penyimpanan pemeriksaan umum dan peresepan obat apotek FEFO. |
| `src/app/bidan/pasien/[id]/kunjungan/umum/sukses/page.tsx` | Halaman konfirmasi sukses pemeriksaan umum. |
| `src/app/bidan/pasien/[id]/kunjungan/kb/page.tsx` | Halaman formulir pelayanan kontrasepsi KB dan penentuan tanggal kontrol kembali. |
| `src/app/bidan/pasien/[id]/kunjungan/kb/actions.ts` | Server Action penyimpanan pelayanan KB dan pembaruan jadwal kontrol. |
| `src/app/bidan/pasien/[id]/kunjungan/imunisasi/page.tsx` | Halaman formulir pencatatan imunisasi bayi/anak dan dosis vaksin. |
| `src/app/bidan/pasien/[id]/kunjungan/imunisasi/actions.ts` | Server Action penyimpanan catatan imunisasi dan batch vaksin. |

### 3.3 Detail & Edit Koreksi Kunjungan
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/page.tsx` | Halaman detail rincian medis lengkap kunjungan beserta badge "Diedit" dan tombol Edit Kunjungan. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/_components/visit-detail-anc.tsx` | Komponen visual rincian klinis kehamilan ANC (tanda vital, HPL, TFU, DJJ, letak janin). |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/_components/visit-detail-umum.tsx` | Komponen visual rincian pemeriksaan umum (keluhan, tanda vital, diagnosis, terapi). |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/_components/visit-detail-kb.tsx` | Komponen visual rincian pelayanan KB (metode kontrasepsi, status akseptor, jadwal kembali). |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/_components/visit-detail-imunisasi.tsx` | Komponen visual rincian imunisasi (suhu tubuh, vaksin yang disuntikkan, nomor batch vaksin). |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/_components/riwayat-perubahan.tsx` | Komponen accordion jejak audit revisi rekam medis dengan pembanding snapshot data lama vs baru. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/page.tsx` | Halaman form edit kunjungan klinis yang memuat initialData dan menonaktifkan draf lokal. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/types.ts` | Definisi tipe parameter dan hasil tanggapan Server Action edit kunjungan. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/actions.ts` | Berkas re-export seluruh Server Action edit kunjungan (ANC, Umum, KB, Imunisasi). |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-anc-action.ts` | Server Action khusus edit kunjungan ANC dengan kunci konkurensi `updatedAt` dan koreksi stok. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-general-action.ts` | Server Action khusus edit pemeriksaan umum dengan rekonsiliasi stok obat apotek. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-kb-action.ts` | Server Action khusus edit pelayanan KB dan jadwal kontrol ulang. |
| `src/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/edit-imunisasi-action.ts` | Server Action khusus edit catatan imunisasi anak dan rincian dosis vaksin. |

---

## 4. Modul Register Rekam Medis (`src/app/bidan/kunjungan/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/kunjungan/page.tsx` | Halaman register seluruh kunjungan klinik dengan filter periode, jenis layanan, dan kategori umur. |
| `src/app/bidan/kunjungan/loading.tsx` | Kerangka loading tabel register rekam medis. |
| `src/app/bidan/kunjungan/_components/kunjungan-view.tsx` | Kontainer utama register kunjungan yang memadukan filter bar, tabel desktop, dan kartu mobile. |
| `src/app/bidan/kunjungan/_components/kunjungan-table-desktop.tsx` | Tabel register rekam medis baris tipis (maksimal 10 baris per halaman) untuk layar desktop. |
| `src/app/bidan/kunjungan/_components/kunjungan-list-mobile.tsx` | Tampilan kartu register kunjungan adaptif untuk layar sentuh HP. |
| `src/app/bidan/kunjungan/_components/filter-usia-popover.tsx` | Popover desktop untuk menyaring kunjungan berdasarkan kategori usia pasien. |
| `src/app/bidan/kunjungan/_components/filter-usia-mobile.tsx` | Bottom sheet penyaring kategori usia pasien pada perangkat mobile. |

---

## 5. Modul Inventaris & Logistik Obat (`src/app/bidan/obat/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/obat/page.tsx` | Halaman katalog obat klinik dengan filter status aktif/nonaktif dan indikator stok menipis. |
| `src/app/bidan/obat/actions.ts` | Server Action tambah/ubah master obat, catat stok masuk batch baru, koreksi stok fisik, dan toggle aktif. |
| `src/app/bidan/obat/loading.tsx` | Kerangka loading katalog obat. |
| `src/app/bidan/obat/error.tsx` | Penangkap galat modul obat klinik. |
| `src/app/bidan/obat/[id]/page.tsx` | Halaman detail satu obat yang memuat rincian batch kedaluwarsa dan kartu stok mutasi. |
| `src/app/bidan/obat/pergerakan/page.tsx` | Halaman log pergerakan stok seluruh obat klinik secara kronologis. |
| `src/app/bidan/obat/_components/obat-view.tsx` | Kontainer utama katalog obat dengan tombol tambah obat baru dan bilah pencarian. |
| `src/app/bidan/obat/_components/obat-table-desktop.tsx` | Tabel katalog obat untuk layar desktop (Nama, Satuan, Kategori, Stok Tersedia, Status). |
| `src/app/bidan/obat/_components/obat-list-mobile.tsx` | Tampilan kartu katalog obat untuk layar mobile. |
| `src/app/bidan/obat/_components/obat-form-dialog.tsx` | Modal dialog tambah obat baru dan koreksi nama/kategori/stok minimal master obat. |
| `src/app/bidan/obat/_components/obat-deactivate-dialog.tsx` | Modal konfirmasi penonaktifan atau pengaktifan kembali obat. |
| `src/app/bidan/obat/_components/obat-status-badge.tsx` | Lencana status stok obat berbasis stok tersedia (Aman, Menipis, Habis). |
| `src/app/bidan/obat/_components/obat-conflict-alert.tsx` | Peringatan bila nama obat yang dimasukkan memiliki duplikasi dengan obat nonaktif. |
| `src/app/bidan/obat/[id]/_components/obat-detail-view.tsx` | Kontainer halaman detail obat dengan tombol tambah stok masuk dan koreksi stok. |
| `src/app/bidan/obat/[id]/_components/obat-detail-header.tsx` | Header informasi nama obat, kategori, satuan, dan total stok tersedia. |
| `src/app/bidan/obat/[id]/_components/batch-tab.tsx` | Tab daftar rincian nomor batch, tanggal kedaluwarsa, jumlah masuk, dan sisa stok fisik. |
| `src/app/bidan/obat/[id]/_components/kartu-stok-tab.tsx` | Tab riwayat mutasi masuk/keluar kartu stok obat dengan saldo berjalan. |
| `src/app/bidan/obat/[id]/_components/kartu-stok-table.tsx` | Tabel mutasi kartu stok obat dengan kolom tanggal, tipe, jumlah, alasan, dan saldo akhir. |
| `src/app/bidan/obat/[id]/_components/kartu-stok-summary-card.tsx` | Kartu ringkasan total obat masuk dan total obat keluar pada periode tertentu. |
| `src/app/bidan/obat/[id]/_components/dialog-stok-masuk.tsx` | Modal form pencatatan penerimaan batch obat baru (Nomor Batch, Kedaluwarsa, Jumlah, Alasan). |
| `src/app/bidan/obat/[id]/_components/dialog-koreksi-stok.tsx` | Modal form koreksi fisik stok obat (penyesuaian stok opname, obat rusak, atau kedaluwarsa). |
| `src/app/bidan/obat/pergerakan/_components/pergerakan-view.tsx` | Kontainer tabel log mutasi seluruh obat klinik dengan tombol unduh CSV. |
| `src/app/bidan/obat/pergerakan/_components/pergerakan-table.tsx` | Tabel kronologis mutasi obat di klinik. |

---

## 6. Modul Jadwal Praktik, Akun Pasien, Laporan, & Pengaturan

### 6.1 Jadwal Praktik & Janji Temu (`src/app/bidan/jadwal/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/jadwal/page.tsx` | Kalender harian jadwal praktik bidan dan pengelolaan janji temu pasien. |
| `src/app/bidan/jadwal/actions.ts` | Server Action konfirmasi, selesai, tolak, dan batalkan janji temu pasien via mesin status. |
| `src/app/bidan/jadwal/loading.tsx` | Kerangka loading jadwal praktik. |
| `src/app/bidan/jadwal/_components/navigasi-tanggal-jadwal.tsx` | Bilah navigasi tanggal hari ini, besok, atau tanggal kustom dengan validasi zona waktu WIB. |
| `src/app/bidan/jadwal/_components/tab-janji.tsx` | Tab daftar janji temu pasien pada tanggal terpilih dengan aksi konfirmasi/selesai/tolak. |
| `src/app/bidan/jadwal/_components/tab-kontrol.tsx` | Tab pengingat jadwal kontrol ulang pasien KB dan ANC yang jatuh tempo pada hari tersebut. |
| `src/app/bidan/jadwal/_components/tabel-janji-desktop.tsx` | Tabel antrean janji temu pasien untuk layar desktop. |
| `src/app/bidan/jadwal/_components/daftar-janji-mobile.tsx` | Daftar kartu antrean janji temu pasien untuk layar sentuh HP. |
| `src/app/bidan/jadwal/_components/menu-aksi-janji.tsx` | Menu popover tombol aksi cepat untuk mengubah status janji temu pasien. |
| `src/app/bidan/jadwal/_components/dialog-alasan-janji.tsx` | Modal dialog wajib pengisian alasan saat bidan menolak atau membatalkan janji temu. |
| `src/app/bidan/jadwal/_components/status-booking-badge.tsx` | Lencana status visual pemesanan janji (Menunggu, Dikonfirmasi, Selesai, Ditolak, Batal). |
| `src/app/bidan/jadwal/_components/__tests__/jadwal-responsive-render.test.tsx` | Pengujian render komponen jadwal responsif layar desktop dan mobile. |

### 6.2 Kelola Akun Portal Pasien (`src/app/bidan/akun-pasien/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/akun-pasien/page.tsx` | Halaman pusat tata kelola akun login pasien yang terdaftar di Supabase Auth. |
| `src/app/bidan/akun-pasien/actions.ts` | Server Action menautkan akun ke pasien, melepas tautan, menghapus akun, dan pencarian akun. |
| `src/app/bidan/akun-pasien/_components/akun-pasien-view.tsx` | Kontainer daftar akun portal, status verifikasi email, dan tombol aksi keamanan. |
| `src/app/bidan/akun-pasien/_components/dialog-tautkan-ke-pasien.tsx` | Modal pencarian dan penautan akun pengguna ke data pasien rekam medis. |

### 6.3 Laporan Praktik Bidan (`src/app/bidan/laporan/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/laporan/page.tsx` | Direktori pilihan 9 jenis laporan resmi klinik PMB Ruswati. |
| `src/app/bidan/laporan/loading.tsx` | Kerangka loading direktori laporan. |
| `src/app/bidan/laporan/[jenis]/page.tsx` | Halaman pratinjau tabel laporan terfilter dengan tombol ekspor PDF dan Excel. |
| `src/app/bidan/laporan/_components/laporan-cards-grid.tsx` | Grid kartu 9 jenis laporan resmi (Kunjungan Bulanan, ANC, Umum, KB, Imunisasi, Pasien, Janji, Stok, Mutasi). |
| `src/app/bidan/laporan/[jenis]/_components/laporan-view.tsx` | Kontainer pratinjau data laporan, kartu statistik ringkas, dan bilah filter periode. |
| `src/app/bidan/laporan/[jenis]/_components/laporan-filter-bar.tsx` | Bilah pemilih periode bulan/kustom dan tombol pemicu unduh "Cetak PDF" & "Unduh Excel". |
| `src/app/bidan/laporan/[jenis]/_components/laporan-stat-cards.tsx` | Kartu metrik agregat data laporan (mis. perbandingan pasien baru vs pasien lama). |
| `src/app/bidan/laporan/[jenis]/_components/laporan-table-desktop.tsx` | Tabel pratinjau data laporan untuk layar desktop. |
| `src/app/bidan/laporan/[jenis]/_components/laporan-list-mobile.tsx` | Tampilan daftar laporan untuk layar mobile. |

### 6.4 Pengaturan Operasional Praktik (`src/app/bidan/pengaturan/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/app/bidan/pengaturan/page.tsx` | Halaman pengaturan profil PMB, kuota booking harian, hari operasional, dan tanggal tutup. |
| `src/app/bidan/pengaturan/actions.ts` | Server Action untuk menyimpan pengaturan kuota klinik dan mengelola tanggal libur operasional. Terdiri dari 4 aksi: (1) `simpanPengaturanAction`: memvalidasi `clinicSettingSchema`, memeriksa tanggal terdampak kuota baru via `cekJanjiTerdampakKuota`, upsert `prisma.clinicSetting` ID 1, me-revalidasi path, dan mengembalikan peringatan jika ada janji melebihi kuota; (2) `cekJanjiTanggalTutupAction`: menghitung jumlah janji terdaftar pada tanggal yang akan diliburkan via `cekJanjiPadaTanggal`; (3) `tambahTanggalTutupAction`: memvalidasi `clinicClosureSchema`, membuat baris `prisma.clinicClosure`, dan me-revalidasi path; (4) `hapusTanggalTutupAction`: menghapus baris `prisma.clinicClosure` berdasarkan ID dan me-revalidasi path. |
| `src/app/bidan/pengaturan/_components/form-kuota-hari.tsx` | Formulir pengaturan kuota harian, pilihan hari buka mingguan (Senin–Sabtu), dan rentang hari booking ke depan. |
| `src/app/bidan/pengaturan/_components/panel-tanggal-tutup.tsx` | Panel daftar tanggal libur khusus klinik dengan tombol hapus dan tombol tambah penutupan. |
| `src/app/bidan/pengaturan/_components/dialog-tambah-penutupan.tsx` | Modal dialog penambahan tanggal libur operasional klinik dengan konfirmasi jumlah janji terdampak. |
