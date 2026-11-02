# Peta Kode SIM PMB Ruswati — Dokumen 05: Komponen Antarmuka Pengguna (src/components/)

Dokumen ini memetakan seluruh komponen antarmuka (*User Interface*) yang dapat digunakan ulang (*reusable*) pada folder `src/components/` dengan path lengkap, fungsi 1–2 kalimat, ekspor utama, dan berkas pemakainya.

---

## 1. Komponen Primitif UI (`src/components/ui/` & `src/components/DateField.tsx`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/DateField.tsx` | Komponen masukan tanggal tunggal terstandarisasi (`type="date"`) dengan label di atas, font 16px (mencegah auto-zoom iOS), dan pesan galat di bawah. |
| `src/components/ui/DateField.tsx` | Berkas re-export komponen DateField terstandarisasi untuk kenyamanan impor dari folder `@/components/ui`. |
| `src/components/ui/Button.tsx` | Tombol terstandarisasi dengan 3 varian (primary, secondary, ghost), target sentuh 48px, dan cincin fokus aksesibilitas ganda. |
| `src/components/ui/FormField.tsx` | Pembungkus label teks, input form, teks bantuan, dan pesan galat validasi dengan tata letak konsisten. |
| `src/components/ui/Badge.tsx` | Lencana status visual dengan teks dan warna semantik (sukses, peringatan, bahaya, netral). |
| `src/components/ui/Dialog.tsx` | Modal dialog aksesibel berbasis elemen dialog HTML dengan focus trap, penutupan tombol Escape, dan backdrop gelap. |
| `src/components/ui/PanelGalat.tsx` | Kartu penanganan galat visual (*error boundary fallback*) dengan pesan bahasa Indonesia ramah dan tombol "Coba Lagi". |
| `src/components/ui/Toast.tsx` | Banner notifikasi status di dalam alur dokumen (*in-flow banner*) yang tidak menutupi tombol aksi utama. |
| `src/components/ui/TurnstileWidget.tsx` | Komponen klien integrasi Cloudflare Turnstile CAPTCHA dengan mode `appearance="interaction-only"` untuk mencegah serangan bot tanpa teka-teki gambar yang mengganggu. |
| `src/components/ui/Skeleton.tsx` | Animasi visual pemuatan data sementara (*loading placeholder*) berbasis Tailwind CSS. |
| `src/components/ui/Tabs.tsx` | Kontrol navigasi tab berganti konten tanpa reload halaman. |
| `src/components/ui/EmptyState.tsx` | Komponen tampilan data kosong dengan ikon ilustratif dan kalimat penjelasan ramah. |

---

## 2. Komponen Navigasi (`src/components/navigation/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/navigation/BidanNav.tsx` | Sidebar navigasi desktop untuk bidan (Beranda, Pasien, Kunjungan, Obat, Jadwal, Akun Pasien, Laporan, Pengaturan). |
| `src/components/navigation/BidanHeaderMobile.tsx` | Header atas layar sentuh dan menu panel samping sementara (*sheet*) untuk perangkat HP. |
| `src/components/navigation/PasienNav.tsx` | Bar navigasi bawah responsif khusus portal pasien (Beranda, Janji, Riwayat, Profil). |
| `src/components/navigation/PasienContentWrapper.tsx` | Pembungkus konten portal pasien yang mengatur jarak aman (*padding-bottom*) dari navigasi bawah. |
| `src/components/navigation/PemilihPasienAktif.tsx` | Dropdown dan bottom sheet pemilih anggota keluarga aktif pada akun portal pasien. |
| `src/components/navigation/LogoutButton.tsx` | Tombol keluar sesi yang memanggil aksi logout server dan membersihkan cookie lokal. |
| `src/components/navigation/back-link.tsx` | Tombol kembali (*BackLink*) yang aman dengan validasi sanitasi parameter URL `kembali`. |
| `src/components/navigation/bidan-nav-items.ts` | Daftar konfigurasi rute, label, dan ikon Lucide menu bidan. |
| `src/components/navigation/bidan-nav-utils.ts` | Helper pencocokan rute aktif (*active link highlight*) untuk navigasi bidan. |
| `src/components/navigation/pasien-nav-utils.ts` | Helper pencocokan rute aktif untuk bar navigasi portal pasien. |

---

## 3. Komponen Tabel & Perkakas Daftar (`src/components/list/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/list/data-panel.tsx` | Kerangka kontainer terpadu untuk daftar data: memadukan bilah pencarian, filter, dan tabel data. |
| `src/components/list/data-panel-toolbar.tsx` | Bilah alat pencarian kata kunci cepat dan tombol pemicu filter. |
| `src/components/list/data-panel-mobile-sheet.tsx` | Bottom sheet filter khusus layar HP yang muncul saat tombol "Filter" ditekan. |
| `src/components/list/active-filter-chips.tsx` | Deretan chip indikator filter aktif yang dapat dihapus satu per satu oleh pengguna. |
| `src/components/list/Pagination.tsx` | Pengontrol navigasi halaman sebelumnya/berikutnya dengan indikator total halaman dan nomor baris. |
| `src/components/list/ResultSummary.tsx` | Teks ringkas jumlah data yang ditemukan (contoh: "Menampilkan 1-10 dari 45 pasien"). |
| `src/components/list/EmptyState.tsx` | Komponen penampil kondisi data kosong pada panel tabel. |
| `src/components/list/filter-popover.tsx` | Popover pilihan filter tunggal/multi untuk layar desktop berbasis Portal document.body. |
| `src/components/list/filter-jenis-popover.tsx` | Popover khusus penyaring jenis kunjungan (ANC, Umum, KB, Imunisasi). |
| `src/components/list/filter-periode-desktop.tsx` | Komponen pemilih periode bulan atau rentang tanggal untuk layar desktop. |
| `src/components/list/filter-periode-popover.tsx` | Popover kalender pemilih tanggal rentang kustom. |
| `src/components/list/filter-periode-shortcuts.tsx` | Tombol pintasan cepat pemilihan rentang waktu (Bulan Ini, Bulan Lalu, 30 Hari). |
| `src/components/list/filter-periode-custom-range.tsx` | Masukan tanggal awal dan akhir untuk rentang tanggal bebas. |

---

## 4. Komponen Manajemen Peresepan Obat (`src/components/obat-diberikan/`)

| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/obat-diberikan/daftar-obat-diberikan.tsx` | Kontainer utama daftar obat yang diresepkan pada form kunjungan ANC dan Umum. |
| `src/components/obat-diberikan/baris-obat-ramping.tsx` | Baris ringkas obat yang telah dimasukkan dengan rincian dosis, satuan, dan pengurangan stok. |
| `src/components/obat-diberikan/penyusun-obat-desktop.tsx` | Panel form input obat untuk layar desktop dengan tata letak adaptif berbasis container queries. |
| `src/components/obat-diberikan/sheet-obat-mobile.tsx` | Bottom sheet form input obat khusus layar HP dengan keyboard numerik yang nyaman. |
| `src/components/obat-diberikan/sheet-obat-picker-section.tsx` | Bagian pencarian katalog obat di dalam bottom sheet mobile. |
| `src/components/obat-diberikan/pemilih-obat.tsx` | Dropdown pintar pencarian obat dari inventaris apotek klinik. |
| `src/components/obat-diberikan/pemilih-obat-popover.tsx` | Popover melayang untuk menampilkan hasil pencarian obat tanpa terpotong batas kartu. |
| `src/components/obat-diberikan/pemilih-obat-sheet.tsx` | Modal layar penuh pencarian obat pada perangkat mobile. |
| `src/components/obat-diberikan/pemilih-obat-list.tsx` | Daftar hasil pencarian obat dengan penanda status stok fisik tersedia. |
| `src/components/obat-diberikan/pemilih-obat-item.tsx` | Baris satu pilihan obat dengan penyorotan teks (*highlight*) kata kunci pencarian. |
| `src/components/obat-diberikan/use-penyusun-obat.ts` | Hook pengelola state isian obat (nama obat, dosis, aturan pakai, jumlah keluar). |
| `src/components/obat-diberikan/use-sheet-obat-form.ts` | Hook pengelola state form obat pada bottom sheet mobile. |
| `src/components/obat-diberikan/validasi-obat-input.ts` | Fungsi validasi input obat (angka bulat/desimal > 0, stok cukup, satuan wajib). |
| `src/components/obat-diberikan/types.ts` | Definisi tipe TypeScript untuk item obat yang diresepkan (`PrescribedMedicineItem`). |

---

## 5. Komponen Rekam Medis & Form Wizard Kunjungan (`src/components/patient/`)

### 5.1 Komponen Pasien Umum
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/PatientHeader.tsx` | Header ringkasan pasien (Nama, No RM, Usia, Jenis Kelamin, Alamat) dengan tombol aksi cepat. |
| `src/components/patient/PatientForm.tsx` | Kerangka formulir pendaftaran dan pengubahan data identitas pasien. |
| `src/components/patient/PatientFormFields.tsx` | Kumpulan input isian demografi (NIK, nama, tanggal lahir, kontak, alamat, orang tua). |
| `src/components/patient/PatientStatusButton.tsx` | Tombol pengubah status aktif/nonaktif pasien dengan konfirmasi dialog. |
| `src/components/patient/PatientMoreMenu.tsx` | Menu popover titik tiga untuk aksi tambahan pada pasien. |
| `src/components/patient/DuplicatePatientAlert.tsx` | Peringatan visual jika ditemukan kemiripan nama dan tanggal lahir dengan pasien yang sudah ada. |
| `src/components/patient/GpaBadge.tsx` | Lencana ringkas skor kehamilan ibu (Gravida, Partus, Abortus). |
| `src/components/patient/JenisBadge.tsx` | Lencana pembeda warna jenis layanan kunjungan (ANC, Umum, KB, Imunisasi). |
| `src/components/patient/TimelineItem.tsx` | Kartu satu riwayat kunjungan pada garis waktu rekam medis pasien. |
| `src/components/patient/dialog-status-pasien.tsx` | Modal konfirmasi penonaktifan atau pengaktifan kembali pasien. |
| `src/components/patient/dialog-tautkan-akun.tsx` | Modal penautan akun portal pengguna ke data pasien rekam medis. |
| `src/components/patient/dialog-lepas-tautan.tsx` | Modal pemutusan hubungan akun portal dari rekam medis pasien. |
| `src/components/patient/dialog-hapus-akun.tsx` | Modal konfirmasi penghapusan login akun pasien oleh bidan. |
| `src/components/patient/PregnancyHistoryTab.tsx` | Tab daftar riwayat kehamilan dan persalinan masa lalu pasien ibu. |
| `src/components/patient/PregnancyHistoryDialog.tsx` | Modal formulir tambah/edit riwayat persalinan masa lalu. |

### 5.2 Formulir Kunjungan Kehamilan ANC (`src/components/patient/anc/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/AncForm.tsx` | Komponen kontainer utama form wizard ANC yang mendukung mode tambah (`mode="create"`) dan edit (`mode="edit"`). |
| `src/components/patient/anc/anc-wizard-header.tsx` | Indikator langkah visual (Langkah 1 s.d. 4) dengan penanda progres. |
| `src/components/patient/anc/anc-step-1.tsx` | Langkah 1 ANC (Tanda Vital & Fisik): tensi darah, berat badan, tinggi badan, LiLA, IMT otomatis, dan status KEK. |
| `src/components/patient/anc/anc-step-2.tsx` | Langkah 2 ANC (Kandungan & Janin): HPHT, HPL otomatis, TFU, denyut jantung janin, posisi kepala janin, dan riwayat obstetri. |
| `src/components/patient/anc/anc-step-3.tsx` | Langkah 3 ANC (Obat yang Diberikan): panel peresepan obat apotek FEFO via `daftar-obat-diberikan.tsx`. |
| `src/components/patient/anc/anc-step-4.tsx` | Langkah 4 ANC (Tinjauan & Konfirmasi): ringkasan seluruh data yang telah diinput sebelum disimpan ke database, serta kolom alasan koreksi. |
| `src/components/patient/anc/anc-auto-results-card.tsx` | Kartu pratinjau hasil hitung otomatis (HPL, usia kehamilan minggu, IMT, status gizi). |
| `src/components/patient/anc/anc-history-section.tsx` | Bagian peninjauan daftar riwayat persalinan masa lalu pasien ibu. |
| `src/components/patient/anc/anc-history-dialog-modal.tsx` | Modal formulir pengisian riwayat persalinan masa lalu di dalam wizard ANC. |
| `src/components/patient/anc/anc-history-entry-list.tsx` | Daftar entri riwayat persalinan masa lalu yang telah dicatat. |
| `src/components/patient/anc/anc-history-format.ts` | Helper pemformatan teks ringkas hasil persalinan masa lalu. |
| `src/components/patient/anc/anc-default-values.ts` | Nilai bawaan (*default values*) state formulir ANC baru. |
| `src/components/patient/anc/anc-submit-helper.ts` | Helper pembuat payload FormData dari state wizard ke Server Action tambah atau edit ANC. |
| `src/components/patient/anc/use-anc-calculations.ts` | Hook reaktif perhitungan HPL, usia kehamilan, dan IMT saat bidan mengetik angka. |
| `src/components/patient/anc/use-anc-draft.ts` | Hook penyimpanan draf sementara di localStorage (otomatis dinonaktifkan saat mode edit). |
| `src/components/patient/anc/use-anc-steps.ts` | Hook logika navigasi langkah wizard dan validasi prasyarat antarlangkah. |
| `src/components/patient/anc/use-online-status.ts` | Hook deteksi status koneksi internet browser untuk peringatan offline. |

### 5.3 Formulir Pemeriksaan Umum (`src/components/patient/umum/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/umum/UmumForm.tsx` | Formulir pemeriksaan kesehatan umum yang mendukung mode tambah dan edit dengan kolom alasan koreksi. |
| `src/components/patient/umum/umum-header.tsx` | Header judul formulir dan tanggal kunjungan periksa umum. |
| `src/components/patient/umum/umum-vitals-section.tsx` | Bagian input tanda vital: tensi darah sistolik/diastolik, berat badan, dan suhu tubuh. |
| `src/components/patient/umum/umum-diagnosis-tindakan-section.tsx` | Bagian input keluhan utama, diagnosis klinis, dan tindakan medis yang diberikan. |
| `src/components/patient/umum/umum-medicines-section.tsx` | Bagian peresepan obat apotek klinik secara FEFO pada pemeriksaan umum. |
| `src/components/patient/umum/umum-submit-helper.ts` | Helper pengiriman payload form pemeriksaan umum ke Server Action tambah atau edit. |
| `src/components/patient/umum/use-umum-draft.ts` | Hook draf penyimpanan sementara pemeriksaan umum di localStorage. |
| `src/components/patient/umum/types.ts` | Definisi tipe data input form pemeriksaan umum. |

### 5.4 Formulir Pelayanan KB (`src/components/patient/kb/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/kb/KbForm.tsx` | Formulir pelayanan kontrasepsi KB untuk kunjungan baru dan mode edit. |
| `src/components/patient/kb/kb-status-metode-section.tsx` | Bagian pilihan metode kontrasepsi (Suntik, Pil, IUD, Implan, Kondom), status akseptor, dan kepastian tidak hamil. |
| `src/components/patient/kb/kb-vitals-schedule-section.tsx` | Bagian pengukuran tensi darah, berat badan, dan penentuan tanggal jadwal kontrol kembali. |
| `src/components/patient/kb/kb-submit-helper.ts` | Helper pengiriman payload form KB ke Server Action tambah atau edit. |
| `src/components/patient/kb/use-kb-draft.ts` | Hook draf formulir KB di localStorage. |
| `src/components/patient/kb/types.ts` | Definisi tipe data input formulir pelayanan KB. |

### 5.5 Formulir Pelayanan Imunisasi (`src/components/patient/imunisasi/`)
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/imunisasi/ImunisasiForm.tsx` | Formulir pencatatan imunisasi bayi dan anak untuk kunjungan baru dan mode edit. |
| `src/components/patient/imunisasi/imunisasi-header.tsx` | Header judul formulir dan tanggal imunisasi. |
| `src/components/patient/imunisasi/imunisasi-growth-section.tsx` | Bagian input suhu tubuh dan berat badan anak saat kunjungan imunisasi. |
| `src/components/patient/imunisasi/imunisasi-vaksin-section.tsx` | Bagian pemilihan jenis vaksin, urutan dosis, dan pencatatan nomor batch vaksin. |
| `src/components/patient/imunisasi/imunisasi-next-schedule-section.tsx` | Bagian penjadwalan tanggal rencana imunisasi berikutnya. |
| `src/components/patient/imunisasi/imunisasi-submit-helper.ts` | Helper pengiriman formulir imunisasi ke Server Action tambah atau edit. |
| `src/components/patient/imunisasi/use-imunisasi-draft.ts` | Hook draf formulir imunisasi di localStorage. |
| `src/components/patient/imunisasi/types.ts` | Definisi tipe data input imunisasi dan item vaksin yang disuntikkan. |

### 5.6 Komponen Riwayat Kehamilan & Timeline
| Berkas | Fungsi (1–2 kalimat) |
|---|---|
| `src/components/patient/pregnancy-history/pregnancy-history-stage-1.tsx` | Tahap 1 formulir riwayat obstetri: tahun persalinan, usia kehamilan, dan kondisi anak saat lahir. |
| `src/components/patient/pregnancy-history/pregnancy-history-stage-2.tsx` | Tahap 2 formulir riwayat obstetri: metode persalinan, penolong persalinan, dan komplikasi kehamilan. |
| `src/components/patient/pregnancy-history/pregnancy-history-fields-birth.tsx` | Bagian rincian kelahiran anak (jenis kelamin, berat lahir gram). |
| `src/components/patient/pregnancy-history/use-pregnancy-history-form.ts` | Hook pengelola state isian formulir riwayat kehamilan masa lalu. |
| `src/components/patient/pregnancy-history/pregnancy-history-types.ts` | Definisi tipe data riwayat persalinan masa lalu. |
| `src/components/patient/timeline/timeline-summary-anc.tsx` | Komponen visual ringkasan kunjungan ANC pada garis waktu rekam medis. |
| `src/components/patient/timeline/timeline-summary-umum.tsx` | Komponen visual ringkasan pemeriksaan umum pada garis waktu rekam medis. |
| `src/components/patient/timeline/timeline-summary-kb.tsx` | Komponen visual ringkasan pelayanan KB pada garis waktu rekam medis. |
| `src/components/patient/timeline/timeline-summary-imunisasi.tsx` | Komponen visual ringkasan vaksin imunisasi pada garis waktu rekam medis. |
| `src/components/patient/timeline/types.ts` | Definisi tipe data item kartu timeline rekam medis pasien. |
