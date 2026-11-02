# SIM PMB Ruswati: Panduan untuk Agent

## Produk

Aplikasi web manajemen pelayanan kesehatan untuk Praktik Mandiri Bidan Ruswati
(Kerja Praktik UMP, 4 minggu). Dua peran saja: BIDAN (admin tunggal) dan PASIEN.
Pasien boleh tidak punya akun (Patient.userId boleh kosong; bidan yang mencatat).
Bahasa antarmuka: Bahasa Indonesia, kalimat pendek, istilah medis disertai penjelasan awam di portal pasien.

## Stack (jangan diganti atau di-upgrade tanpa izin)

- Next.js 16.4.2 (App Router, folder src/), React 19, TypeScript strict
- Tailwind CSS (ikuti versi yang terpasang di package.json)
- Prisma 7.10.1 DIKUNCI. Jangan upgrade ke 8.x (masih RC).
  Client ada di src/generated/prisma (generator prisma-client), pakai driver adapter @prisma/adapter-pg.
- PostgreSQL di Supabase, Supabase Auth lewat @supabase/ssr
- Zod + React Hook Form, ikon lucide-react

## Aturan keamanan (WAJIB, ini data rekam medis)

1. Prisma hanya dipakai di server (Server Component, Server Action, Route Handler). Jangan pernah diimpor di Client Component.
2. Prisma MELEWATI Row Level Security. Maka SETIAP query data pasien harus difilter di server menurut pengguna yang login:
   PASIEN hanya boleh data miliknya (patient.userId == user.id); BIDAN boleh semua.
   Buat helper: requireUser(), requireBidan(), requirePasienOwn().
3. Peran dibaca dari tabel profiles di server. Jangan percaya peran dari input klien.
4. Hanya pakai Project URL dan publishable key Supabase. DILARANG memakai atau menulis secret/service_role key.
5. Validasi semua input dengan Zod di sisi server.
6. Jangan mencatat (log) data pasien. Data uji hanya data dummy.
7. DILARANG mengubah prisma/schema.prisma, .env, atau menjalankan prisma db push / migrate tanpa persetujuan eksplisit.
8. Aksi hapus data medis tidak ada; gunakan penonaktifan (Patient.aktif).

## Desain (ikuti Design Brief)

- Hanya mode terang. Font dipaketkan lewat @fontsource; jangan memakai next/font/google (bergantung jaringan saat build dan bermasalah di Turbopack). Font IBM Plex Sans 400/500/600, angka tabular (tabular-nums).
- Warna: paper #FBF8F3, card #FFFFFF, sunken #F3EEE6, line #E4DDD0, line-strong #8A948F,
  ink #1E2A28, ink-2 #55625F, teal-700 #0F5C55 (aksi utama), teal-800 #0B4540 (hover), teal-50 #E3F0EE,
  success #276B42 / #E4F3EA, warning #8A5300 / #FFF3DB, danger #B3261E / #FCE8E6.
- Radius 8 (input, chip), 12 (tombol, kartu), 16 (dialog, sheet). Hindari bayangan; pakai border 1px.
- Target sentuh minimal 48px. Label selalu di atas isian. Status selalu ikon + kata (jangan hanya warna).
- Cincin fokus selalu terlihat: 2px putih lalu 2px teal-700.
- Satu layar satu aksi utama. Form maksimal 3 langkah.
- Hindari: gradien, glassmorphism, kartu di dalam kartu, ilustrasi dekoratif, warna merah muda "ibu-bayi".

## Konvensi

- Struktur: src/app/(auth)/ (masuk, daftar), src/app/bidan/, src/app/pasien/, src/lib/, src/components/
- Server Action di actions.ts dalam folder rutenya; skema Zod di src/lib/validation/
- Next.js 16: file proteksi rute bernama src/proxy.ts (bukan middleware.ts). Verifikasi di dokumentasi resmi, jangan menebak.
- Pesan commit bahasa Indonesia: "feat: ...", "fix: ...". Satu commit per tugas kecil.
- Sebelum menyatakan selesai: jalankan `npm run lint` dan `npm run build`, lalu laporkan hasilnya.
- Satu implementasi per fitur; perbaikan versi baru menghapus versi lama dalam commit yang sama.
- Kalau tidak yakin soal API versi baru, baca dokumentasi di node_modules atau situs resmi, jangan mengarang.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Batas ukuran dan modularisasi (WAJIB)

- Maksimal 300 baris per file buatan kita (.ts, .tsx, .css), termasuk komentar dan baris kosong.
  Dikecualikan: src/generated, berkas konfigurasi, lockfile. Target nyaman: di bawah 150 baris.
- Pecah sebelum mencapai 250 baris. Jangan menunggu melewati 300.
- Satu komponen utama per file. Nama file kebab-case, nama komponen PascalCase.
- page.tsx tipis: hanya requireBidan(), ambil data, lalu susun komponen. Tidak ada logika bisnis di dalamnya.
- Pembagian tanggung jawab:
  - Logika bisnis murni (hitung HPL, IMT, usia, G P A, kelayakan): src/lib/, ada uji vitest.
  - Validasi Zod: src/lib/validation/<fitur>.ts
  - Query Prisma: src/lib/queries/<fitur>.ts (hanya server)
  - Server Action: actions.ts di folder rute; bila melewati 300 baris, pecah per aksi.
  - Komponen khusus satu rute: folder \_components di samping page.tsx (awalan underscore tidak menjadi rute).
  - Hook khusus satu rute: folder \_hooks. Komponen yang dipakai 2 rute atau lebih pindah ke src/components.
- Wizard/form panjang: satu file per langkah, satu file hook draf, satu file kerangka.
- Dilarang membuat utils.ts serbaguna; beri nama sesuai isi. Hindari file barrel (index.ts).
- Memecah file TIDAK boleh mengubah perilaku, teks UI, atau validasi; semua uji harus tetap lulus.
- Sebelum menyatakan selesai: jalankan `npm run cek:baris` dan laporkan file terbesar.

## Pola daftar

1. Ukuran halaman bertingkat: `UKURAN_HALAMAN_BARIS = 10` untuk baris tipis (tinggi <= 56px), `UKURAN_HALAMAN_KARTU = 5` untuk baris lebih tinggi. Setiap daftar baru memilih tingkat menurut tinggi barisnya.
2. Popover dan dropdown: dirender lewat Portal ke `document.body` dan tidak boleh terpotong kartu (`overflow-hidden`) atau melewati tepi layar (gunakan deteksi tabrakan/collision padding).
3. Tautan lintas halaman: selalu memakai `denganKembali` untuk menyertakan URL asal, dan halaman tujuan menampilkan `BackLink` di atas judul hanya bila parameter `kembali` valid dan aman.
4. Beranda: tidak boleh menduplikasi menu sidebar (tanpa pengulangan tautan/kartu menu yang sudah ada di navigasi utama).
5. Tombol Filter hanya bila ada filter: perkakas daftar hanya menampilkan tombol "Filter" (dan lencana serta bottom sheet-nya) bila daftar itu punya minimal satu filter selain pencarian. Daftar tanpa filter hanya menampilkan SearchField di semua ukuran layar.
6. Status stok sumber tunggal: daftar obat, detail obat, kartu "Stok perlu perhatian", dan panel "Perlu perhatian" di Beranda HARUS memakai satu fungsi `statusStok` yang sama dari `src/lib/stok.ts` dan berbasis stok TERSEDIA (batch belum kedaluwarsa).
7. Daftar pasien hanya memiliki pencarian.

## Elemen menempel dan tata letak mobile

1. Larangan fixed/sticky menutupi konten: tidak boleh ada elemen fixed atau floating action button (FAB) di HP yang menutupi data atau konten halaman. Aksi utama diletakkan di dalam alur dokumen (mis. tombol selebar penuh 48px tepat di bawah header), aksi sekunder diletakkan di menu popover "Lainnya". PENGECUALIAN tunggal: panel menu navigasi HP bidan (`BidanHeaderMobile`) boleh `fixed` karena sengaja dibuka pengguna, sementara, dan mudah ditutup (X, lapisan gelap, Escape, pindah halaman); tanpa bayangan, memakai garis tipis token yang ada.
2. Bar aksi di dalam alur: bar aksi menempel pada form dan wizard di HP berada DI DALAM alur dokumen (`position: sticky` di dasar kontainer form, bukan fixed); kontainer form diberi padding bawah `pb-[calc(tinggi+env(safe-area-inset-bottom))]` dan `scroll-padding-bottom` (mis. `scroll-pb-28`) agar isian yang fokus tidak tertutup keyboard/bar aksi (WCAG 2.2 Focus Not Obscured).
3. Bar navigasi bawah (hanya ada di portal pasien; panel bidan tidak punya bar bawah) disembunyikan pada form dan wizard di HP (`pasien/baru`, `pasien/[id]/ubah`, dsb.) agar tidak ada dua bar bertumpuk; halaman menyediakan panah kembali atau tombol "Batal".
4. Tumpukan sticky atas di HP <= 112px: PatientHeader tidak menempel di HP (ikut menggulir); hanya baris Tab yang menempel; total tumpukan sticky atas tidak boleh melebihi 112px.
5. Toast dan banner notifikasi: di HP tampil di kepala halaman atau di atas bar aksi dengan jarak aman minimal 8px, tidak menutupi tombol aksi utama.

## Aturan inventaris stok dan obat yang diberikan

1. **Satu jalur simpan obat**: Semua jenis kunjungan yang memberikan obat (ANC, Umum, dsb.) HARUS memakai fungsi tunggal `simpanObatDiberikan(tx, recordId, baris)` di `src/lib/queries/obat-diberikan.ts`. Dilarang menduplikasi logika pemisahan stok/obat lain, validasi FEFO, pengurangan stok, atau pencatatan riwayat. Uji vitest penjaga regresi wajib ada dan lulus.
2. **Revalidasi cache stok wajib**: Setiap aksi server (Server Action) yang mengubah jumlah stok atau batch obat HARUS memanggil `revalidatePath` untuk `/bidan`, `/bidan/obat`, `/bidan/obat/[id]`, dan halaman kartu stok/pergerakan terkait agar UI selalu sinkron tanpa data basi.
3. **Satuan bebas dan pengurangan stok aman**: Satuan pada pemberian obat adalah isian ketik bebas. Pengurangan stok memakai satuan stok obat: otomatis bila satuan sama dan jumlah bulat, selain itu bidan mengisi 'Kurangi stok' secara eksplisit. Semua langkah wizard memakai lebar kontainer yang sama.

## Integritas data dan penanganan galat

1. **Penanganan constraint unik lewat petaGalatPrisma**: Semua penangkapan galat Prisma (khususnya P2002 Unique Constraint Violation seperti nama obat, nomor RM, email profil, userId) di seluruh Server Action WAJIB dipetakan lewat `petaGalatPrisma` (`src/lib/galat-prisma.ts`) menjadi pesan berbahasa Indonesia yang jelas dan ramah pengguna. Tidak boleh ada pesan error 500 mentah ke pengguna.
2. **Data dinonaktifkan harus dapat ditemukan dan diaktifkan kembali**: Data yang disembunyikan karena status nonaktif (seperti obat nonaktif atau pasien nonaktif) HARUS selalu memiliki jalur untuk ditemukan (mis. filter status) dan diaktifkan kembali. Deteksi duplikat pada formulir pendaftaran/penambahan baru harus mencakup data nonaktif dan menawarkan aksi "Aktifkan kembali" alih-alih menolak tanpa jalan keluar atau membuat entri duplikat.
3. **Ketahanan koneksi database**: Galat koneksi database (Prisma P1001, P1002, P1008, P1017, ECONNREFUSED, ETIMEDOUT, ENOTFOUND) dideteksi via `adalahGalatKoneksiDb` (`src/lib/galat-db.ts`) dan ditampilkan sebagai pesan ramah "Database tidak dapat dijangkau. Periksa koneksi internet lalu coba lagi." dengan tombol "Coba lagi". Catatan log hanya memuat kode error tanpa data medis/pasien.
4. **Kueri mentah hanya lewat Prisma.sql terparameter**: Pemanggilan kueri SQL mentah (`$queryRaw`) DILARANG menyusun string query dari masukan pengguna secara langsung. Semua kondisi dan parameter WAJIB dibungkus dengan `Prisma.sql` terparameter dan potongan kondisi statis yang dipetakan secara ketat (mis. lewat switch-case).
5. **Koreksi dan edit rekam medis**: Koreksi rekam medis tidak menghapus isi lama (revisi disimpan di tabel `medical_record_revisions` dengan snapshot lengkap sebelum perubahan); stok dikoreksi lewat mutasi baru, bukan edit langsung; edit memakai validasi yang sama dengan pembuatan.

## Kategori umur pasien

1. **Sumber tunggal kategori umur**: Seluruh kategori umur pasien dan definisinya (balita: kurang dari 5 tahun; anak: 5 sampai kurang dari 12; remaja: 12 sampai kurang dari 18; dewasa: 18 sampai kurang dari 60; lansia: 60 ke atas) HARUS berada di satu berkas `src/lib/kategori-umur.ts` dan dipakai ulang di seluruh komponen filter register kunjungan maupun laporan mendatang.

## Pola formulir dan wizard

1. **Langkah wizard maksimal ringan**: Satu tugas per langkah form wizard (mis. Langkah 1 Pemeriksaan fisik, Langkah 2 Kandungan/Kehamilan, Langkah 3 Obat yang diberikan, Langkah 4 Tinjauan ringkas). Dilarang menggabungkan tugas berbeda dalam satu langkah yang membebani kognisi pengguna.
2. **Lebar kontainer wizard seragam**: Semua langkah wizard (termasuk langkah obat) memakai lebar kontainer yang identik (maksimal 560px / max-w-140) tanpa pelebaran khusus. Panel penyusun obat memakai container query (@container) dengan tata letak panel 4 baris yang adaptif.
3. **Isian panel penyusun terisolasi**: Isian panel penyusun atau isian sementara TIDAK boleh menjadi bagian skema yang divalidasi saat Simpan. Hanya baris obat yang telah ditambahkan ke daftar yang divalidasi. Bila panel penyusun terisi sebagian saat pengguna menekan Lanjut atau Simpan, tampilkan pesan di bawah panel dan jangan mengirim serta jangan berpindah langkah.
4. **Navigasi galat dan penanganan kunci tak terlihat**: Galat yang tidak terlihat tidak boleh memicu pindah langkah tanpa pesan. Saat server mengembalikan galat, pindah ke langkah PERTAMA yang memuat isian bergalat yang TERLIHAT, dan tampilkan ringkasan galat di puncak halaman (`role="alert"`) dengan tautan ke isiannya. Kunci galat yang tidak terpetakan tampil di ringkasan sebagai "Terdapat kesalahan pada: ..." tanpa lompatan langkah.
5. **Uji kirim isian minimal wajib**: Setiap form dan wizard wajib punya uji "kirim dengan isian minimal" untuk memastikan payload minimal (hanya isian wajib) lolos validasi dan berhasil disimpan.
6. **Uji penjaga regresi setiap perbaikan bug**: Setiap perbaikan bug menambah uji penjaga (guard test) menggunakan vitest (dan React Testing Library untuk komponen) agar kesalahan serupa tidak terjadi kembali.
7. **Uji penjaga jalur nyata dan kontrak baris obat**: Uji penjaga untuk form harus melewati jalur nyata (komponen sampai skema server); skema baris yang sama dipakai klien dan server; jumlahKeluar otomatis dihitung server, bukan dipercayai dari klien.

## Aturan booking dan jadwal praktik

1. **Aturan booking janji temu**: Booking hanya dapat dilakukan mulai H+1 sampai H+maksHari (1-60 hari, bawaan 30 hari). Waktu acuan hari ini berbasis zona waktu Asia/Jakarta (dihitung di server tanpa memicu galat Date.now()). Kuota harian diperiksa terhadap janji terisi (status MENUNGGU dan DIKONFIRMASI) dan wajib dikunci menggunakan `pg_advisory_xact_lock` per tanggal dalam satu transaksi Prisma terparameter (`Prisma.sql`). Batas janji temu aktif: maksimal 1 janji per pasien per tanggal, dan maksimal 3 janji aktif mendatang per pasien.
2. **Transisi status hanya lewat transisiStatus**: Seluruh transisi status janji temu (MENUNGGU, DIKONFIRMASI, DITOLAK, BATAL, SELESAI) WAJIB melewati fungsi `transisiStatus` di `src/lib/booking/aturan.ts`. Alasan wajib diisi (3-200 karakter) untuk penolakan dan pembatalan oleh bidan. Pasien hanya dapat membatalkan janji untuk tanggal mendatang (tanggal > hariIni).
3. **Pengaturan praktik dibaca dari ClinicSetting, bukan konstanta**: Kuota harian, hari buka operasional mingguan (`hariBuka`), dan maksimal hari booking ke depan (`maksHariBooking`) WAJIB dibaca dari tabel `ClinicSetting` di database, bukan memakai konstanta hardcoded. Penutupan tanggal operasional dikelola melalui model `ClinicClosure`.
4. **Penautan akun hanya oleh bidan**: Penautan akun portal pengguna (`Profile` peran PASIEN) ke rekam medis (`Patient`) dan pelepasan tautan akun HANYA boleh dilakukan oleh BIDAN. Akun dengan peran BIDAN tidak boleh ditautkan ke pasien. Transaksi penautan memvalidasi status belum tertaut dan menangani galat unik lewat `petaGalatPrisma`.

## Portal pasien

1. **patientId hanya dari user.id**: Prisma melewati RLS; kueri portal WAJIB memfilter data menurut pasien yang tertaut pada akun login. `patientId` TIDAK PERNAH diterima dari klien, URL, atau FormData; ia selalu diturunkan dari `user.id` lewat `requirePasienTertaut()`.
2. **Pencegahan IDOR (404 untuk data pihak lain)**: Permintaan data milik pasien lain (riwayat kunjungan, janji temu) yang diminta lewat id di URL atau input klien WAJIB menghasilkan `notFound()` (404), bukan 403 atau pesan galat berbeda.
3. **Catatan internal bidan tidak tampil**: Kolom `catatan` internal bidan pada `MedicalRecord` DILARANG disertakan dalam kueri (`select`) maupun tampilan portal pasien. Portal hanya menyajikan ringkasan ramah awam.
4. **Akun keluarga**: Satu akun pengguna dapat terhubung dengan beberapa anggota keluarga (maksimal 6 pasien), dengan pemilihan pasien aktif berbasis cookie yang divalidasi.
5. **Penautan dan pembuatan data pasien baru**: Penautan akun portal pengguna ke rekam medis yang sudah ada HANYA boleh dilakukan oleh BIDAN. Pendaftaran mandiri melalui formulir "Saya pasien baru" membuat data pasien baru dan memeriksa duplikat (aktif maupun nonaktif) berbasis nama (tanpa membedakan huruf besar-kecil) dan tanggal lahir. Jika ditemukan data serupa, sistem mengembalikan pesan netral "Data serupa sudah ada. Hubungi bidan untuk menautkan akun Anda." tanpa membuat data baru dan tanpa membocorkan identitas pihak lain.
6. **Kartu berobat tidak ada di portal**: Kartu berobat tidak ada di portal.

## Aturan Beranda, Pemulihan Akun, Identitas Keluarga, Status Entitas, dan DateField

1. **Tautan Janji Menunggu pada Beranda**: Tautan janji menunggu konfirmasi di panel "Perlu perhatian" beranda bidan HARUS menautkan ke tanggal janji spesifik (`?tanggal=YYYY-MM-DD&status=menunggu&kembali=/bidan`). Bila ada beberapa tanggal berbeda, tautan ringkasan menuju ke tanggal terdekat yang menunggu. Parameter tanggal wajib divalidasi di server (berbasis zona waktu Asia/Jakarta: jam 00.00-06.59 WIB aman tanpa pergeseran hari) dan format tidak valid jatuh ke tanggal hari ini (bukan error 500). Halaman tujuan menampilkan penanda tanggal yang dilihat serta BackLink dengan kembali ke beranda.
2. **Alur Pemulihan Kata Sandi (Lupa Sandi)**: Pemulihan sandi memakai alur PKCE Supabase via `/auth/callback` yang menukar kode ke sesi pemulihan lalu meneruskan ke `/atur-ulang-sandi`. Pesan permintaan reset selalu netral ("Jika email terdaftar, tautan telah dikirim") untuk mencegah enumerasi akun. Formulir atur ulang kata sandi mewajibkan sesi pemulihan aktif (redirect ke `/lupa-sandi?pesan=sesi_habis` jika tanpa sesi). Tombol kirim email dibatasi hitung mundur 60 detik di klien, dan pesan batas frekuensi (rate limit) dari Supabase diterjemahkan ke bahasa Indonesia yang ramah.
3. **Identitas Keluarga dan Penanggung Jawab di Sisi Bidan**: Pasien yang terhubung dengan akun portal menampilkan label ringkas "Keluarga: <nama pemilik akun>" pada daftar pasien bidan, dan filter pencarian mencocokkan nama pemilik akun tanpa menimbulkan N+1 query. Halaman detail pasien menampilkan kartu "Keluarga / Penanggung Jawab" hanya jika pasien memiliki akun portal (tanpa tanda kosong "-" untuk pasien non-portal), berisi nama dan kontak tersimpan dari pemilik akun utama serta daftar anggota lain yang dapat diklik.
4. **Konsistensi Status Aktif / Nonaktif Entitas**: Satu entitas hanya memiliki SATU tombol pengubah status utama yang label dan aksinya mengikuti status data terkini dari server (bukan state klien yang usang). Penonaktifan dan pengaktifan kembali (pasien, obat) WAJIB memanggil `revalidatePath` untuk halaman daftar dan detail terkait. Pasien yang dinonaktifkan menampilkan tombol "Aktifkan kembali" dan menonaktifkan aksi kunjungan baru dengan tooltip/keterangan jelas. Filter daftar status (seperti obat) mendukung status "Aktif" (bawaan), "Nonaktif", dan "Semua" secara presisi.
5. **Standarisasi Komponen DateField Tunggal**: Seluruh masukan tanggal di aplikasi HARUS menggunakan komponen terstandarisasi `<DateField>` dari `src/components/DateField.tsx` (native `type="date"`, min-h >= 48px, font 16px, label selalu di atas, error di bawah, pintasan di luar input). DILARANG menggunakan `<input type="date">` mentah atau membuat masker/pemformatan ketik manual yang menyebabkan karakter berulang atau melompatnya segmen tanggal. Uji penjaga (`date-field-guard.test.ts`) wajib ada dan lulus.

## Aturan Menu Laporan Bidan, Ekspor, dan Privasi Data

1. **Hak Akses dan Keamanan Parameter Ekspor**: Pembuatan dan pengunduhan laporan (PDF & Excel) HANYA dapat dilakukan oleh peran BIDAN (`requireBidan` pada halaman `/bidan/laporan`, `/bidan/laporan/[jenis]`, dan route handler `/api/laporan/ekspor`). Data pasien dan data medis DILARANG disertakan dalam query string URL (hanya parameter filter teknis: `jenis`, `format`, `periodeTipe`, `bulan`, `dari`, `sampai`, `status`, `kategoriUmur`, `tipeStok`).
2. **Struktur Laporan Berbasis Registry Modular**: Setiap jenis laporan didefinisikan sebagai satu objek `LaporanDefinisi` di `src/lib/laporan/definisi/` dan didaftarkan ke `REGISTRY` (`src/lib/laporan/registry.ts`). Penambahan laporan baru (termasuk formulir resmi laporan bulanan bidan mendatang) dilakukan dengan membuat berkas definisi baru tanpa mengubah alur logika utama dan tanpa if-else raksasa.
3. **Standar Ekspor PDF & Excel Serverless**:
   - PDF dibuat menggunakan `jspdf` dan `jspdf-autotable` murni (tanpa browser headless/Chromium), memuat kop praktik resmi dari `ClinicSetting`, header tabel berulang tiap halaman (`everyPage`), nomor halaman di footer ("Halaman X dari Y"), dan ruang tanda tangan bidan di akhir.
   - Excel dibuat menggunakan `exceljs` menghasilkan format `.xlsx` bersih (bukan CSV mentah) dengan header tebal berwarna brand (#0F5C55), lebar kolom pas, tipe sel angka/tanggal yang tepat, dan baris ringkasan total di bawah.
   - Batas maksimal ekspor dibatasi hingga 5.000 baris dengan pesan galat ramah pengguna jika terlampaui.
4. **Privasi Data Laporan**:
   - Laporan agregat (Kunjungan Bulanan) hanya memuat agregat jenis layanan, kategori usia, dan status Baru/Lama tanpa mengekspos diagnosis sensitif atau resep internal.
   - Laporan klinis (ANC, Imunisasi, KB, Umum) hanya memuat parameter klinis terkait (usia kehamilan, vital sign, vaksin, metode KB) dengan identitas nomor RM, nama pasien, dan usia. Catatan internal bidan (`MedicalRecord.catatan`) DILARANG disertakan.
   - Laporan logistik (Stok Obat, Mutasi Obat) hanya memuat pergerakan inventaris dan nama obat tanpa mengaitkan identitas riwayat medis pasien.
   - Laporan administrasi (Daftar Pasien, Janji Kunjungan) hanya memuat identitas kontak umum (nama, nomor RM, telepon, alamat ringkas, status).

## Aturan Pemilih Anggota Keluarga Portal, Jadwal Praktik Bidan, Filter Laporan, dan Identitas Praktik

1. **Pemilih Anggota Keluarga di Portal Pasien**:
   - **Satu tujuan = satu pintu masuk per layar**: Dilarang menyediakan lebih dari satu tautan/tombol menuju halaman tujuan yang sama pada layar atau menu yang sama. Penambahan anggota keluarga HANYA berada di dalam halaman "Kelola anggota keluarga" (`/pasien/keluarga`). Header dan navbar portal tidak boleh memuat tautan "Tambah anggota" yang menduplikasi menu kelola.
   - Area ketuk pemilih keluarga dan aksi terkait minimal 44px (WCAG).
   - Menu pemilih keluarga menampilkan daftar anggota (nama dan ringkasan usia/kategori umur, mis. "Dewasa • 28 thn"), dengan tanda centang pada anggota yang aktif, serta SATU tautan "Kelola Anggota Keluarga" di bagian bawah menu.
   - Akun dengan hanya 1 pasien aktif menampilkan nama biasa tanpa menu dropdown, disertai SATU tautan "Kelola anggota keluarga" menuju `/pasien/keluarga`. Pasien nonaktif tidak pernah muncul di daftar pemilih.
   - Berganti pasien aktif divalidasi ketat di sisi server (`gantiPasienAktifAction`: wajib milik `user.id` yang login dan `aktif: true`).
   - Setelah berganti anggota, pengguna tetap berada di bagian yang sama (Beranda tetap Beranda, Riwayat tetap Riwayat), namun ID detail spesifik (seperti `/pasien/riwayat/[id]` atau `/pasien/janji/[id]`) WAJIB direset ke root section terkait (`/pasien/riwayat`, `/pasien/janji`) dan seluruh cache path portal direvalidasi (`revalidatePath("/", "layout")`).
   - Tampilan di HP berupa modal / bottom sheet lebar penuh yang bertumpu di atas navigasi bawah (bottom-18) tanpa menutupi tab bawah, serta dapat ditutup via tombol silang, ketuk di luar (backdrop), dan tombol `Escape`.

2. **Tampilan Jadwal Praktik Bidan**:
   - **Satu baris navigasi tanggal ringkas (~48px)**: Dilarang menggunakan strip minggu ganda yang redundan. Navigasi tanggal disatukan dalam satu baris ringkas: `[‹] [Nama Hari, Tanggal Bulan Tahun] [Hari ini (hanya jika bukan hari ini)] [›] [DateField lompat tanggal]`. Panah berpindah per hari. Tidak ada penanda tanggal ganda.
   - **Baris ringkasan kompak satu baris**: Menampilkan teks ringkas: "Terisi X dari Y · Z menunggu · ANC A · Imunisasi B · KB C · Umum D". Jika klinik tutup atau libur, penanda jelas dan alasannya ditampilkan di baris yang sama.
   - **Filter Status dan Jenis kompak**: Disajikan sejajar atau di bawah ringkasan berupa dropdown kecil (`<select>`) tanpa label yang memakan tempat.
   - **Tabel janji desktop (`>= 768px`) terstandarisasi**: Menggunakan `table-fixed` dengan lebar kolom eksplisit dan `min-w-0` agar tidak bertabrakan:
     - `Pasien` (nama dengan title lengkap, truncate, nomor RM kecil)
     - `Jenis` (badge)
     - `Keluhan` (satu baris dipotong ellipsis, teks lengkap di title)
     - `Status` (badge status, jam diajukan teks kecil di bawah)
     - `Aksi` (lebar tetap): SATU tombol utama menurut status (Menunggu -> "Konfirmasi", Dikonfirmasi -> "Catat kunjungan") + SATU tombol popover menu "⋯" (Selesai, Tolak, Batalkan, Lihat Profil). Dilarang menampilkan 3 tombol berjejer. Popover aksi dirender via `createPortal` ke `document.body` dengan deteksi tabrakan viewport.
   - **Tata letak mobile (`< 768px`)**: Diubah menjadi kartu bertumpuk rapi (header: pasien + jenis + status, body: keluhan, footer: tombol aksi utama + menu ⋯), bukan tabel yang terpotong.
   - **Tab Kontrol Terjadwal**: Memakai pola baris periode tanggal yang ringkas (~48px) dan layout tabel tetap yang konsisten.
   - Keadaan kosong ("Tidak ada janji di hari ini") menampilkan tombol langsung menuju tanggal terdekat yang memiliki janji temu aktif.

3. **Penyederhanaan Filter Laporan Bidan**:
   - Filter laporan disajikan dalam satu baris ringkas: `[FilterPeriodePopover]` `[Filter khusus laporan 1-2]` `[Reset]`. Dilarang membuat panel filter besar yang membebani layar.
   - Pemilih periode wajib memakai komponen dropdown standar `FilterPeriodePopover` dua kolom dengan preset Bulan ini (bawaan), Bulan lalu, 3 bulan terakhir, Tahun ini, dan rentang tanggal DateField. Dilarang membuat komponen pemilih periode baru.
   - Filter khusus dibatasi maksimal 1-2 pilihan bernilai tinggi per laporan (mis. jenis layanan untuk kunjungan, metode untuk KB, status stok untuk stok obat, status aktif untuk pasien).
   - Di atas hasil data ditampilkan kalimat ringkas status filter aktif (contoh: "Menampilkan: Laporan Pemeriksaan Kehamilan (ANC), Oktober 2026").

4. **Standar Identitas Praktik dan Bidan**:
   - Seluruh nama faskes dan bidan wajib bersumber dari satu konstanta tunggal `IDENTITAS_PRAKTIK` di `src/lib/identitas-praktik.ts`.
   - Judul dan Kop Dokumen resmi (PDF & Excel): HANYA memuat nama tempat "Praktik Mandiri Bidan Ruswati" (kapital: "PRAKTIK MANDIRI BIDAN RUSWATI") TANPA gelar atau embel-embel apa pun di belakangnya.
   - Ruang Tanda Tangan resmi: WAJIB berformat "Bdn. Ruswati, S.ST." (bukan STR, bukan format lain).
   - Uji penjaga (`identitas-laporan.test.ts`) wajib ada dan memastikan tidak ada string "STR" atau gelar di kop dokumen dan memastikan keseragaman nama.




## Aturan Responsif dan Target Sentuh

1. **Ukuran dalam rem, bukan px**: Ukuran teks WAJIB memakai skala Tailwind (`text-xs` = 12px adalah batas terkecil) atau nilai rem. DILARANG `text-[Npx]` dan dimensi px tetap, agar tampilan ikut skala ukuran dasar peramban/pengguna. Teks di bawah 12px dilarang. Hanya bobot 400/500/600 yang dipaketkan: DILARANG `font-bold`/`font-extrabold` (tebal palsu); pakai `font-semibold`.
2. **Target sentuh**: minimal 44px (komponen bawaan 48px). Lantai global untuk layar sentuh ada di `globals.css` (`@media (pointer: coarse)`, layer base). Dilarang `min-h-8/9/10` dan tombol ikon di bawah 44px; kotak centang/radio 20px dan label diketuk penuh. Isian di layar sentuh berfont 16px (mencegah zoom otomatis iOS). Placeholder wajib berkontras >= 4.5:1.
3. **Navigasi HP bidan: tombol menu kiri atas**: Header HP (< lg, tinggi `--tinggi-header-mobile`, menempel di atas) memuat tombol hamburger di KIRI (44x44px, `aria-label="Buka menu"`, `aria-expanded`, `aria-controls`) lalu nama praktik (bukan `<h1>`). Ketuk membuka panel dari kiri (80% layar, maks. 20rem) berisi SEMUA tujuan dari `NAV_SEMUA` (satu-satunya sumber daftar, juga untuk sidebar desktop), info akun, dan tombol Keluar. Panel tertutup lewat tombol X, lapisan gelap, Escape, atau pindah halaman; fokus masuk ke panel dan kembali ke tombol menu; fokus terkunci di panel; gulir halaman terkunci selama terbuka. Tidak ada bar navigasi bawah bidan dan tidak ada ruang cadangan bawah; header menu tetap tampil di form/wizard. Tujuan baru ditambahkan ke `NAV_SEMUA`.
4. **Tinggi header HP satu token**: header menempel HP memakai `--tinggi-header-mobile` (3.5rem) dan daftar tab menempel memakai token yang sama sebagai offset `top`. Tumpukan sticky atas di HP <= 112px.
5. **Satu `<h1>` per halaman dan satu gaya judul**: bidan `text-xl sm:text-2xl font-semibold text-ink leading-tight`; portal dan halaman publik `text-2xl font-semibold text-ink leading-tight`. Brand pada header bukan `<h1>`.
6. **Toast dalam alur dokumen**: `Toast` tidak boleh `fixed`; tampil di kepala halaman.
7. **Dialog**: dialog kustom wajib `role="dialog"`, `aria-modal`, `aria-labelledby`, dan `max-h-[90dvh] overflow-y-auto` agar tombol tetap terjangkau saat keyboard HP terbuka. Tanpa bayangan, radius 16px (`rounded-lg`).
8. **Galat, kosong, memuat seragam**: semua `error.tsx` memakai `PanelGalat` (`src/components/ui/PanelGalat.tsx`); keadaan kosong memakai `EmptyState`; memuat memakai `Skeleton`. Setiap area utama (`/bidan`, `/pasien`, akar) punya `error.tsx`; akar punya `not-found.tsx`.
9. **Uji penjaga**: `responsif-guard.test.ts` (tanpa px teks, tanpa font-bold, tanpa min-h < 44px, Toast tidak fixed, satu h1, token CSS, tanpa sisa fitur Ukuran Teks, tanpa bar bawah bidan) dan `bidan-header-mobile.test.tsx` wajib lulus.

## Pengerasan Autentikasi, Peran, dan CAPTCHA (Cloudflare Turnstile)

1. **Pesan galat autentikasi seragam**: Seluruh aksi autentikasi (`masuk`, `daftar`, `lupa-sandi`, `atur-ulang-sandi`, dan ubah sandi profil) WAJIB memetakan galat Supabase melalui `petaGalatAuthSupabase` di `src/lib/auth-galat.ts` ke pesan Bahasa Indonesia yang tetap:
   - Kredensial salah atau akun tidak ada: `"Email atau kata sandi salah."` (tanpa membedakan keduanya).
   - Terlalu banyak percobaan (rate limit / 429): `"Terlalu banyak percobaan. Coba lagi beberapa menit lagi."`
   - CAPTCHA gagal/kedaluwarsa: `"Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi."`
   - Email belum dikonfirmasi: `"Email Anda belum dikonfirmasi. Periksa kotak masuk email Anda untuk menyelesaikan konfirmasi."`
   - Galat lain: `"Terjadi kendala. Coba lagi sebentar."`
   - DILARANG menampilkan teks galat mentah (`error.message`) dari Supabase ke UI atau mencatatnya bersama alamat email. Pendaftaran dengan email yang sudah terdaftar harus mengembalikan pesan netral yang sama seperti pendaftaran baru (`"Periksa email Anda untuk konfirmasi."`) agar tidak membocorkan keberadaan akun.
2. **Peran tidak pernah dari klien**: Aplikasi DILARANG mengirim, menerima, atau memercayai `role` dari input klien maupun `user_metadata` (`options.data`). Peran pengguna selalu dibaca dari tabel `profiles` di server melalui Prisma (`requireBidan()`, `requirePasien()`, `requirePasienTertaut()`), dan browser tidak pernah mengakses tabel via PostgREST (`supabase.from(...)`).
3. **Cloudflare Turnstile (hanya Site Key publik di aplikasi)**: Halaman `/masuk`, `/daftar`, dan `/lupa-sandi` menggunakan komponen `<TurnstileWidget>` (`appearance="interaction-only"`). Hanya `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (publik) yang boleh ada di kode, `.env`, atau Vercel; **Secret Key Turnstile HANYA dipasang di dashboard Supabase Auth dan DILARANG ditaruh di repo atau variabel lingkungan aplikasi**. Bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` kosong (mis. di lokal), widget tidak dirender dan formulir tetap berjalan tanpa `captchaToken`. Bila diisi, tombol kirim nonaktif sampai token tersedia, token dikirim via `options.captchaToken`, dan widget wajib di-reset setelah setiap percobaan.
4. **Akun login dan rekam medis terpisah; hapus akun hanya oleh bidan; tidak memakai service role; jangan log email**:
   - Akun login (`Profile` / `auth.users`) dan data rekam medis (`Patient` / `MedicalRecord`) selalu terpisah. Memutus tautan hanya mengubah `Patient.userId` menjadi `null` pada satu pasien. Menghapus akun login melepas tautan seluruh pasien pada akun tersebut (`Patient.userId = null`), menghapus `Profile`, dan menghapus `auth.users` dalam satu transaksi Prisma terparameter (`Prisma.sql`), tanpa pernah menghapus data pasien atau rekam medis.
   - Penghapusan akun login HANYA boleh dilakukan oleh BIDAN (`requireBidan()`, menerima `patientId` lalu menurunkan `userId` di server, memverifikasi `Profile.role === "PASIEN"`, dan menolak penghapusan akun BIDAN atau akun sendiri) dengan konfirmasi ketik `HAPUS`. Pasien tidak boleh menghapus akunnya sendiri.
   - DILARANG menggunakan `SUPABASE_SERVICE_ROLE_KEY`. DILARANG mencatat (log) alamat email atau data pribadi, dan tampilan detail pasien bidan wajib menyamarkan email akun (`samarkanEmail`, mis. `a***@gmail.com`). Penggantian email oleh pasien memakai `supabase.auth.updateUser({ email })` dengan pesan konfirmasi seragam (anti-enumerasi) dan menyinkronkan `profiles.email` setelah terkonfirmasi.

## Efisiensi Permintaan Server (Auth Ber-cache dan Kueri Paralel)

1. **Jangan memanggil auth/profile langsung di banyak tempat, pakai fungsi ber-`cache()`**: Di Server Component, Layout, dan Route Handler, DILARANG memanggil `supabase.auth.getUser()` atau `prisma.profile.findUnique()` secara langsung di banyak tempat. Seluruh pembacaan pengguna dan profil WAJIB memakai fungsi ber-`cache()` dari `src/lib/auth.ts` (`getCurrentUser()`, `getCurrentProfile()`, `getDaftarPasienAkun()`, `requireBidan()`, `requirePasien()`, `requirePasienTertaut()`) agar dalam satu permintaan HTTP panggilan ke Supabase Auth dan pembacaan profil database hanya terjadi satu kali dan dibagi antara layout, halaman, serta helper.
2. **Proxy wajib me-refresh sesi lewat `getClaims` dan menulis cookie; jangan kembali ke cek keberadaan cookie saja**: Pada rute terproteksi (`/bidan/*`, `/pasien/*`, `/atur-ulang-sandi`, `/api/*`), `src/proxy.ts` WAJIB membuat klien Supabase (`createServerClient` dengan `getAll`/`setAll` yang menulis cookie ke `request` dan `NextResponse`, termasuk saat redirect) dan memanggil `await supabase.auth.getClaims()` untuk menyegarkan token yang kedaluwarsa serta melakukan redirect optimistis ke `/masuk?redirect=...` bila klaim tidak valid. Jangan kembali ke cek keberadaan cookie saja karena Server Component tidak dapat menulis cookie. Rute publik (`/`, `/masuk`, `/daftar`, `/lupa-sandi`, `/auth/callback`, aset) dilewati tanpa panggilan jaringan. Hasil `getClaims()` di proxy tidak boleh dipakai sebagai dasar otorisasi atau peran.
3. **Kueri independen pakai `Promise.all`**: Kueri Prisma yang tidak saling bergantung dalam satu halaman, fungsi kueri, atau Route Handler WAJIB dijalankan secara paralel dengan `Promise.all` (mis. `findMany` + `count`, atau beberapa statistik di beranda), sedangkan kueri yang bergantung tetap berurutan. DILARANG memparalelkan kueri di dalam `$transaction` interaktif yang mengandalkan urutan kunci seperti `pg_advisory_xact_lock` (mis. `buatBooking`). DILARANG menyimpan cache data pasien lintas permintaan (`unstable_cache` atau `revalidate` pada data medis).


