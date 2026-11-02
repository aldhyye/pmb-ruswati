# Peta Kode SIM PMB Ruswati — Dokumen 07: Tanya Jawab Dosen Pembimbing (30 Pertanyaan Kunci)

Dokumen ini memuat **30 pertanyaan kritis dan mendalam** yang berpotensi diajukan oleh dosen pembimbing atau penguji, disertai jawaban lugas berbasis kode sumber proyek SIM PMB Ruswati beserta rujukan berkasnya.

---

### 1. Mengapa memilih Next.js App Router dan bukan React SPA biasa (seperti Vite)?
**Jawaban**:
Aplikasi ini mengelola data rekam medis pasien yang sangat sensitif. Pada React SPA murni, seluruh logika bisnis, kueri data, dan pustaka basis data dikompilasi ke bundel JavaScript yang diunduh ke browser pengguna. Dengan **Next.js App Router**, komponen dijalankan di server (*React Server Components*). Kueri database, kredensial koneksi, dan otorisasi peran dieksekusi 100% di server; browser hanya menerima HTML dan data presentasi yang aman. Selain itu, *Server Actions* menyederhanakan alur mutasi data formulir tanpa perlu membuat lapisan REST API terpisah.
* **Bukti Berkas**: `src/proxy.ts`, `src/app/bidan/layout.tsx`.

---

### 2. Mengapa memilih Supabase Auth dan bukan membuat tabel pengguna serta enkripsi JWT manual?
**Jawaban**:
Membangun sistem autentikasi sendiri berisiko tinggi terhadap celah keamanan (seperti kebocoran *salt* enkripsi, manajemen *refresh token*, dan serangan *timing attack*). Supabase Auth menyediakan infrastruktur autentikasi terkelola berstandar industri dengan enkripsi kata sandi kuat, alur PKCE (*Proof Key for Code Exchange*), rotasi token otomatis, dan penyimpanan cookie sesi *HTTP-only*. Kami tetap mengontrol otorisasi peran secara independen di database kami sendiri lewat tabel `profiles`.
* **Bukti Berkas**: `src/lib/supabase/server.ts`, `src/app/auth/callback/route.ts`.

---

### 3. Mengapa menggunakan Prisma ORM 7 dan bukan menulis query SQL mentah saja?
**Jawaban**:
Prisma ORM menyediakan *type-safety* ujung-ke-ujung (*end-to-end*). Perubahan pada model database di `prisma/schema.prisma` langsung menghasilkan tipe TypeScript pada kueri kode. Hal ini mencegah kesalahan fatal saat kompilasi (*compile-time error*) bila ada salah ketik nama kolom atau ketidakcocokan tipe data. Untuk performa tertentu seperti register kunjungan, Prisma tetap mendukung kueri mentah terparameter yang aman via `Prisma.sql`.
* **Bukti Berkas**: `prisma/schema.prisma`, `src/lib/prisma.ts`, `src/lib/queries/kunjungan-raw.ts`.

---

### 4. Mengapa validasi formulir menggunakan pustaka Zod?
**Jawaban**:
Zod memungkinkan pembuatan satu skema validasi (*single source of truth*) yang deklaratif dan dapat dipakai ganda (*isomorphic*):
1. Di sisi klien untuk memberikan pesan kesalahan instan kepada pengguna tanpa perlu membebani server.
2. Di sisi server di dalam Server Actions untuk memblokir data cacat atau manipulasi HTTP request secara mutlak.
* **Bukti Berkas**: `src/lib/validation/patient.ts`, `src/lib/validation/anc.ts`.

---

### 5. Bagaimana peran (Role) pengguna ditentukan dan mengapa klien tidak bisa memanipulasinya?
**Jawaban**:
Peran pengguna **tidak pernah** dibaca dari payload token JWT yang dikirim klien atau dari input formulir. Setiap kali fungsi otorisasi dipanggil (`requireBidan` atau `requirePasien`), sistem memverifikasi `user.id` dari sesi Supabase, lalu melakukan kueri langsung ke tabel `profiles` di PostgreSQL:
`SELECT role FROM profiles WHERE id = user.id`.
Karena kueri dijalankan langsung di server yang aman, penyerang tidak dapat mengubah perannya menjadi `BIDAN` hanya dengan mengedit cookie atau payload request.
* **Bukti Berkas**: `src/lib/auth.ts`, `src/app/(auth)/masuk/actions.ts`.

---

### 6. Apa itu RLS (Row Level Security) di PostgreSQL dan mengapa Prisma melewatinya?
**Jawaban**:
RLS adalah fitur PostgreSQL untuk memfilter hak baca/tulis baris tabel berdasarkan identitas sesi pengguna database. Di Supabase PostgreSQL, RLS sengaja diaktifkan pada seluruh tabel tanpa policy untuk mengunci akses langsung jika ada permintaan dari klien publik atau anonim Supabase.
Namun, Prisma Client yang berjalan di server Next.js terhubung menggunakan connection string dengan peran server PostgreSQL (postgres role) yang memiliki wewenang superuser/bypass RLS. Akibatnya, Prisma secara teknis **selalu melewati (*bypass*) RLS database**.
Oleh karena itu, **keamanan dan isolasi data rekam medis tidak boleh bergantung pada RLS**, melainkan dijamin 100% pada lapisan kode aplikasi di server:
1. Setiap Server Component dan Server Action memanggil fungsi otorisasi ketat (`requireBidan()` atau `requirePasienTertaut()`).
2. Pasien hanya dapat membaca atau memanipulasi data miliknya yang secara eksplisit difilter dengan kondisi `patient.userId == user.id`.
3. Bidan diotentikasi berdasarkan peran di tabel `profiles` di database sebelum diizinkan mengakses data klinik secara menyeluruh.
* **Bukti Berkas**: Aturan Keamanan di `AGENTS.md`, `src/lib/auth.ts`, `src/lib/queries/riwayat.ts`.

---

### 7. Bagaimana sistem mencegah kebocoran data antar pasien (celah IDOR)?
**Jawaban**:
IDOR (*Insecure Direct Object Reference*) terjadi jika Pasien A mengganti ID di URL browser untuk melihat rekam medis Pasien B (misal: `/pasien/riwayat/uuid-pasien-b`).
SIM PMB Ruswati mencegahnya dengan memvalidasi kepemilikan rekam medis di sisi server: kueri selalu menyertakan kondisi bahwa ID kunjungan harus berelasi dengan pasien milik akun yang login. Jika ID tidak cocok, sistem langsung mengembalikan fungsi Next.js `notFound()` (HTTP 404), bukan 403, agar penyerang tidak dapat menebak keberadaan ID tersebut.
* **Bukti Berkas**: `src/app/pasien/riwayat/[id]/page.tsx`, `src/lib/__tests__/portal-idor-guard.test.ts`.

---

### 8. Bagaimana catatan rahasia internal bidan dilindungi agar tidak terbaca oleh pasien?
**Jawaban**:
Pada model `MedicalRecord`, terdapat kolom `catatan` yang diperuntukkan bagi catatan observasi pribadi bidan. Pada seluruh kueri yang melayani portal pasien (`src/lib/queries/riwayat.ts`), kolom `catatan` **secara eksplisit tidak disertakan dalam klausa `select` Prisma**. Dengan demikian, data catatan internal tidak pernah dikirimkan melalui jaringan ke browser pasien.
* **Bukti Berkas**: `src/lib/queries/riwayat.ts`, `src/app/pasien/riwayat/[id]/page.tsx`.

---

### 9. Bagaimana sistem mengelola satu akun portal yang memiliki banyak anggota keluarga?
**Jawaban**:
Relasi antara tabel `profiles` dan `patients` adalah **1-ke-banyak (1:N)**. Satu akun email portal dapat memiliki hingga 6 baris pasien di tabel `patients` (misalnya Ibu dan 3 anaknya). Pasien yang sedang aktif dipilih menggunakan cookie HTTP aman `pasien_aktif_id`. Setiap Server Action memvalidasi bahwa `pasien_aktif_id` tersebut benar-benar memiliki `userId == user.id` yang login.
* **Bukti Berkas**: `src/lib/auth.ts`, `src/app/pasien/actions.ts`, `src/app/pasien/keluarga/actions.ts`.

---

### 10. Mengapa pasien boleh tidak memiliki akun portal di sistem ini?
**Jawaban**:
Secara fakta operasional di Praktik Mandiri Bidan, banyak pasien yang merupakan bayi baru lahir, balita, atau lansia yang tidak memiliki ponsel pintar atau email. Pada skema database, kolom `Patient.userId` bersifat opsional (*nullable*). Bidan dapat mendaftarkan dan mencatat rekam medis pasien secara langsung tanpa mewajibkan akun login portal.
* **Bukti Berkas**: `prisma/schema.prisma`, `src/app/bidan/pasien/baru/page.tsx`.

---

### 11. Bagaimana rumus perhitungan Hari Perkiraan Lahir (HPL) diimplementasikan?
**Jawaban**:
HPL dihitung secara otomatis menggunakan **Rumus Naegele**:
1. Menjumlahkan tanggal HPHT dengan +7 hari terlebih dahulu beserta penanganan limpahan hari/bulan (*day overflow*).
2. Mengevaluasi bulan hasil penjumlahan:
   - Bila bulan hasil $\le$ Maret (Januari s.d. Maret): Bulan + 9, Tahun tetap.
   - Bila bulan hasil $>$ Maret (April s.d. Desember): Bulan - 3, Tahun + 1.
Sistem juga menghitung usia kehamilan presisi dalam hitungan minggu dan hari berdasarkan selisih tanggal periksa terhadap HPHT via fungsi `hitungUsiaKehamilan()`.
* **Bukti Berkas**: `src/lib/pregnancy.ts`, `src/lib/__tests__/pregnancy.test.ts`.

---

### 12. Bagaimana cara menghitung Indeks Massa Tubuh (IMT) dan mendeteksi Kurang Energi Kronis (KEK)?
**Jawaban**:
IMT dihitung dengan rumus baku antropometri: $\text{IMT} = \frac{\text{Berat Badan (kg)}}{(\text{Tinggi Badan (m)})^2}$, dibulatkan ke 1 tempat desimal via fungsi `hitungImt()`.
Kategori status gizi IMT diatur secara spesifik sesuai standar PMB Ruswati di `src/lib/anthropometry.ts`:
- **Kurus**: $\text{IMT} < 18.5$
- **Normal**: $18.5 \le \text{IMT} \le 25.0$ (tepat 18.5 dan 25.0 termasuk kategori Normal)
- **Gemuk**: $> 25.0 \le 27.0$ (tepat 27.0 termasuk kategori Gemuk)
- **Obesitas**: $> 27.0$

Deteksi risiko KEK (Kurang Energi Kronis) pada ibu hamil dihitung melalui fungsi `isRisikoKek()` berdasarkan ukuran Lingkar Lengan Atas (LiLA):
- Bila $\text{LiLA} < 23.5\text{ cm}$: sistem mendeteksi risiko KEK (berisiko tinggi).
- Bila $\text{LiLA} \ge 23.5\text{ cm}$: tidak berisiko KEK.
* **Bukti Berkas**: `src/lib/anthropometry.ts`, `src/lib/__tests__/anthropometry.test.ts`, `src/components/patient/anc/anc-step-1.tsx`.

---

### 13. Bagaimana sistem menghitung skor Gravida, Partus, dan Abortus (GPA) secara otomatis?
**Jawaban**:
Skor GPA menggambarkan riwayat kehamilan wanita:
- **Gravida (G)**: Total kehamilan yang pernah dialami (termasuk kehamilan yang sedang berlangsung).
- **Partus (P)**: Jumlah persalinan yang pernah terjadi (anak lahir hidup atau mati setelah usia gestasi mampu bertahan).
- **Abortus (A)**: Jumlah keguguran yang pernah dialami sebelum janin mampu bertahan hidup.
Sistem menghitungnya dari tabel `pregnancy_histories` dan menyajikannya dalam lencana ringkas `G... P... A...`.
* **Bukti Berkas**: `src/lib/gpa.ts`, `src/lib/__tests__/gpa.test.ts`.

---

### 14. Bagaimana metode First Expired, First Out (FEFO) bekerja pada stok obat klinik?
**Jawaban**:
Setiap penerimaan obat dicatat ke tabel `stock_batches` dengan kolom tanggal `kedaluwarsa`. Ketika obat diresepkan pada kunjungan ANC atau Umum, fungsi `simpanObatDiberikan()` mengurutkan batch obat yang masih memiliki sisa stok (`jumlahSisa > 0`) berdasarkan `kedaluwarsa ASC`. Batch yang kedaluwarsanya paling dekat akan dipotong terlebih dahulu hingga jumlah kebutuhan resep terpenuhi secara otomatis.
* **Bukti Berkas**: `src/lib/queries/stok.ts`, `src/lib/queries/obat-diberikan.ts`.

---

### 15. Apa perbedaan antara stok fisik, stok tersedia, dan stok kedaluwarsa?
**Jawaban**:
- **Stok Fisik**: Total seluruh sisa obat yang ada di gudang klinik dari seluruh batch.
- **Stok Kedaluwarsa**: Jumlah obat dari batch yang tanggal kedaluwarsanya sudah lewat dari hari ini.
- **Stok Tersedia**: Stok fisik dikurangi stok kedaluwarsa ($\text{Stok Tersedia} = \text{Stok Fisik} - \text{Stok Kedaluwarsa}$).
Seluruh keputusan peresepan dan status indikator obat (Aman, Menipis, Habis) **wajib berbasis stok tersedia**, bukan total stok fisik, agar obat basi tidak pernah diresepkan ke pasien.
* **Bukti Berkas**: `src/lib/stok.ts`, `src/lib/__tests__/stok.test.ts`.

---

### 16. Bagaimana jika kuantitas obat pada resep berbeda satuan dengan satuan stok di apotek?
**Jawaban**:
Di apotek, obat dicatat dalam satuan stok dasar (misal: *tablet*). Di formulir peresepan, bidan bebas mengetik satuan (misal: *1 strip*). Fungsi `hitungPenguranganStok()` memeriksa: jika nama satuan sama dan jumlah bulat, pengurangan stok otomatis; jika satuan berbeda atau pecahan, bidan wajib mengisi kolom "Kurangi stok" secara manual dengan angka satuan dasar apotek agar pengurangan kartu stok fisik tetap akurat.
* **Bukti Berkas**: `src/lib/obat/pengurangan-stok.ts`, `src/lib/queries/obat-diberikan.ts`.

---

### 17. Mengapa pencatatan rekam medis dan pemotongan stok obat harus berada dalam satu transaksi atomik?
**Jawaban**:
Untuk menjamin prinsip **Atomicity (ACID)**. Jika rekam medis berhasil disimpan tetapi pemotongan stok obat gagal (misalnya karena koneksi putus atau stok tiba-tiba kurang), maka data kunjungan akan tercatat tanpa ada mutasi obat yang sesuai di inventaris. Dengan membungkus keduanya di dalam `prisma.$transaction`, jika salah satu langkah gagal, seluruh operasi dibatalkan (*rollback*), sehingga integritas database tetap konsisten.
* **Bukti Berkas**: `src/app/bidan/pasien/[id]/kunjungan/anc/save-anc-transaction.ts`.

---

### 18. Bagaimana sistem mencegah perebutan kuota booking janji temu (Race Condition / Overbooking)?
**Jawaban**:
Jika kuota harian klinik tersisa 1 slot dan ada 2 pasien yang menekan tombol pesan pada milidetik yang sama, kueri `SELECT COUNT(*)` biasa dapat menyebabkan kedua janji lolos.
SIM PMB Ruswati mencegahnya dengan menjalankan penguncian tingkat transaksi PostgreSQL:
`SELECT pg_advisory_xact_lock(hashtext('booking_' || tanggal))`.
Kueri ini mengunci tanggal tersebut selama transaksi berlangsung; permintaan kedua wajib mengantre sampai transaksi pertama commit. Saat giliran transaksi kedua memeriksa kuota, kuota sudah penuh dan permintaan kedua ditolak dengan aman.
* **Bukti Berkas**: `src/lib/queries/booking.ts`, `src/lib/booking/__tests__/aturan.test.ts`.

---

### 19. Mengapa penentuan tanggal booking memakai zona waktu Asia/Jakarta (WIB) dan bukan Date.now() server?
**Jawaban**:
Fungsi serverless Next.js di hosting (seperti Vercel) berjalan pada zona waktu UTC (GMT+0). Pada jam 00:00 s.d. 06:59 pagi di Indonesia Barat (WIB = UTC+7), waktu UTC masih berada di hari kemarin. Menggunakan `Date.now()` server akan menyebabkan tanggal booking bergeser mundur 1 hari. Modul `src/lib/waktu-wib.ts` menggunakan objek `Intl.DateTimeFormat` dengan opsi `timeZone: "Asia/Jakarta"` sehingga pergantian hari di aplikasi selalu tepat pada jam 00:00 WIB.
* **Bukti Berkas**: `src/lib/waktu-wib.ts`, `src/lib/booking/aturan.ts`.

---

### 20. Apa fungsi pencatatan revisi rekam medis (MedicalRecordRevision)?
**Jawaban**:
Standar hukum medis melarang penghapusan atau penimpaan catatan rekam medis secara diam-diam tanpa jejak audit (*audit trail*). Ketika bidan mengedit kunjungan yang salah ketik, data lama tidak hilang begitu saja. Sistem mengambil cuplikan lengkap data lama (`snapshotSebelum`) sebelum dimutasi, menyimpannya di tabel `medical_record_revisions`, mencatat bidan yang mengedit, waktu edit, serta alasan koreksi yang dapat ditinjau kembali di halaman detail kunjungan.
* **Bukti Berkas**: `prisma/schema.prisma`, `src/lib/queries/revisi-kunjungan.ts`.

---

### 21. Bagaimana sistem mencegah konflik jika dua bidan mengedit rekam medis yang sama secara bersamaan?
**Jawaban**:
Sistem menerapkan **Optimistic Concurrency Control**. Kolom `updatedAt` pada `MedicalRecord` dikirimkan ke formulir edit sebagai nilai `terakhirDiperbarui`. Sebelum transaksi edit disimpan, sistem memeriksa:
`IF record.updatedAt != terakhirDiperbarui THEN ROLLBACK`.
Jika bidan A sudah menyimpan perubahan lebih dahulu, `updatedAt` di database telah berubah, sehingga ketika bidan B menekan simpan, sistem menolak dengan pesan ramah `DataSudahBerubahError` (*"Data kunjungan telah diperbarui oleh pengguna lain. Muat ulang halaman."*).
* **Bukti Berkas**: `src/lib/queries/edit-kunjungan-anc-umum.ts`, `src/lib/__tests__/edit-kunjungan.test.ts`.

---

### 22. Bagaimana stok dikoreksi jika kunjungan yang telah tersimpan diedit oleh bidan?
**Jawaban**:
Melalui modul `koreksiStokKunjungan()`:
1. Jika jumlah obat dikurangi atau dihapus: stok dikembalikan ke `StockBatch` asalnya secara terbalik (LIFO) dan dicatat `StockMovement` bertipe `MASUK` dengan keterangan koreksi.
2. Jika jumlah obat ditambah: kekurangan stok dikeluarkan secara FEFO dan dicatat `StockMovement` bertipe `KELUAR`. Jika stok apotek tidak mencukupi, seluruh transaksi dibatalkan.
3. Jika daftar obat tidak berubah: mutasi stok dilewati untuk menghemat proses database.
* **Bukti Berkas**: `src/lib/queries/koreksi-stok-kunjungan.ts`, `src/lib/__tests__/koreksi-stok-kunjungan.test.ts`.

---

### 23. Mengapa sistem tidak menyediakan tombol hapus rekam medis secara permanen?
**Jawaban**:
Sesuai Peraturan Menteri Kesehatan tentang Rekam Medis (Permenkes), berkas rekam medis adalah dokumen hukum yang tidak boleh dimusnahkan sembarangan dan wajib disimpan minimal 5 tahun. Oleh karena itu, aplikasi secara tegas **tidak menyediakan tombol DELETE rekam medis**. Jika terjadi kesalahan input, mekanisme yang disediakan adalah koreksi revisi rekam medis. Untuk entitas pasien atau obat yang tidak aktif lagi, sistem menggunakan status penonaktifan (`aktif: false`).
* **Bukti Berkas**: Aturan Keamanan di `AGENTS.md`, tombol status di `src/components/patient/PatientStatusButton.tsx`.

---

### 24. Bagaimana perlindungan serangan bot pada halaman login dan pendaftaran diterapkan?
**Jawaban**:
Aplikasi mengintegrasikan **Cloudflare Turnstile** dengan mode `appearance="interaction-only"`. Komponen `TurnstileWidget` merender container tantangan yang mengeksekusi verifikasi di browser pengguna. Token CAPTCHA dikirimkan bersama FormData dan divalidasi oleh Supabase Auth saat Server Action dijalankan, sehingga upaya serangan bot otomatis langsung digagalkan di pintu masuk.
* **Bukti Berkas**: `src/components/ui/TurnstileWidget.tsx`, `src/app/(auth)/masuk/actions.ts`.

---

### 25. Bagaimana sistem menangani potensi serangan Open Redirect pada rute callback autentikasi?
**Jawaban**:
Penyerang sering memanipulasi parameter query `next` pada URL login (misal: `/auth/callback?next=//situs-jahat.com`) untuk menjebak korban.
Fungsi `sanitasiRedirectPath()` di `src/app/auth/callback/route.ts` memverifikasi ketat parameter tujuan:
- Wajib berawalan satu garis miring `/`.
- Menolak awalan `//`, `/\\`, atau `\\`.
- Menolak URL absolut yang memuat skema `http:`, `https:`, atau `javascript:`.
Jika tidak lolos, pengalihan otomatis dipaksa kembali ke halaman utama `/`.
* **Bukti Berkas**: `src/app/auth/callback/route.ts`, `src/lib/__tests__/auth-callback-redirect.test.ts`.

---

### 26. Bagaimana laporan resmi PDF dan Excel dapat dibuat di lingkungan serverless tanpa kehabisan memori?
**Jawaban**:
Banyak aplikasi web membangkitkan PDF menggunakan Chromium/Puppeteer yang membutuhkan memori besar (> 500 MB) dan lambat.
SIM PMB Ruswati menggunakan pustaka JavaScript murni:
1. **PDF**: `jspdf` dan `jspdf-autotable` yang sangat ringan, cepat, dan bekerja murni dalam memori tanpa browser eksternal.
2. **Excel**: `exceljs` yang menghasilkan file biner `.xlsx` terstruktur dan terkompresi.
3. Batasan kueri maksimal 5.000 baris (`MAKS_BARIS_EKSPOR`) menjamin penggunaan RAM serverless tetap di bawah 100 MB.
* **Bukti Berkas**: `src/app/api/laporan/ekspor/route.ts`, `src/lib/laporan/pdf.ts`, `src/lib/laporan/excel.ts`.

---

### 27. Mengapa antarmuka aplikasi tidak menggunakan warna merah muda dekoratif atau bayangan tebal?
**Jawaban**:
Mengikuti panduan desain profesional klinik (*Design Brief*):
- Aplikasi ditujukan untuk efisiensi kerja klinis bidan, bukan situs komersial atau promosi.
- Warna merah muda dekoratif khas ibu-anak dihindari agar kontras klinis tinggi dan tidak melelahkan mata bidan yang memeriksa rekam medis berjam-jam.
- Menggunakan palet ramah medis: *Paper* (`#FBF8F3`), garis pembatas tipis 1px (`#E4DDD0`), dan aksi utama *Teal* (`#0F5C55`).
- Bayangan tebal dan efek *glassmorphism* dihindari agar performa rendering di ponsel pintar tetap ringan.
* **Bukti Berkas**: Standar Desain di `AGENTS.md`, variabel tema di `src/app/globals.css`.

---

### 28. Bagaimana strategi pengujian otomatis menjamin keandalan sistem tanpa merusak basis data produksi?
**Jawaban**:
Pengujian unit dan integrasi menggunakan **Vitest**. Kami menerapkan teknik *mocking* untuk lapisan jaringan Supabase dan koneksi Prisma via `vi.fn()` dan `vi.hoisted()`. Dengan cara ini, seluruh 613 skenario kasus uji dari 83 berkas pengujian dieksekusi murni di RAM dalam waktu ~5.7 detik, tanpa perlu terhubung ke internet dan tanpa risiko mengotori database produksi dengan data sampah.
* **Bukti Berkas**: `vitest.config.ts`, `src/lib/__tests__/portal-real-path-booking.test.ts`.

---

### 29. Apa saja batasan atau limitasi sistem yang ada saat ini? (Kejujuran Akademis)
**Jawaban**:
Sebagai proyek Kerja Praktik berdurasi 4 minggu, beberapa batasan sistem yang jujur kami akui:
1. Belum ada integrasi notifikasi pesan instan WhatsApp/SMS otomatis ketika janji temu disetujui (saat ini bidan dan pasien melihat status melalui portal web).
2. Belum ada modul kasir/keuangan pembukuan laba-rugi (fokus saat ini murni pada rekam medis klinis dan logistik stok obat).
3. Ekspor laporan dibatasi maksimal 5.000 baris per unduhan untuk menjaga batas memori serverless.
4. Tanda tangan bidan pada PDF saat ini berupa ruang tanda tangan manual cetak, belum menggunakan sertifikat tanda tangan elektronik digital tersertifikasi (BSrE).
* **Bukti Berkas**: `src/app/api/laporan/ekspor/route.ts`, `src/lib/laporan/pdf.ts`.

---

### 30. Apa rencana pengembangan lanjutan untuk meningkatkan kemanfaatan sistem di masa depan?
**Jawaban**:
1. **Integrasi WhatsApp Business API**: Mengirimkan pengingat otomatis H-1 jadwal kontrol KB dan jadwal imunisasi anak langsung ke ponsel ibu.
2. **Integrasi SATUSEHAT Kemenkes RI**: Menghubungkan rekam medis PMB Ruswati ke platform SatuSehat nasional menggunakan standar format FHIR (*Fast Healthcare Interoperability Resources*).
3. **Pencetakan Barcode / QR Code Nomor RM**: Pemasangan kode QR pada buku KIA pasien agar bidan cukup memindai kartu fisik untuk langsung membuka rekam medis di komputer klinik.
4. **Modul Rekapitulasi Pendapatan & Kasir**: Menambahkan pencatatan tarif layanan dan retribusi obat untuk membantu pelaporan keuangan operasional praktik mandiri bidan.
* **Bukti Berkas**: `prisma/schema.prisma`, `docs/peta-kode/00-ringkasan.md`.
