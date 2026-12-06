import type {
  DummyPatient,
  DummyPregnancyHistory,
  KelompokPasien,
} from "./types";
import {
  buatTimestampWib,
  buatUuidDeterministik,
  tambahHariYmd,
  tanggalLahirDariUsia,
} from "./helpers";

interface SpesifikasiPasien {
  kelompok: KelompokPasien;
  nama: string;
  jenisKelamin: "PEREMPUAN" | "LAKI_LAKI";
  usiaTahun: number;
  usiaBulan?: number;
  usiaHari?: number;
  dusun: string;
  rt: string;
  namaOrangTua: string | null;
}

const SPESIFIKASI_PASIEN: SpesifikasiPasien[] = [
  // 4 Bayi < 12 bulan (layak imunisasi)
  { kelompok: "BAYI", nama: "Arjuna Pratama Putra", jenisKelamin: "LAKI_LAKI", usiaTahun: 0, usiaBulan: 2, usiaHari: 12, dusun: "Mawar", rt: "01", namaOrangTua: "Rina Lestari" },
  { kelompok: "BAYI", nama: "Naira Azzahra Putri", jenisKelamin: "PEREMPUAN", usiaTahun: 0, usiaBulan: 4, usiaHari: 8, dusun: "Melati", rt: "02", namaOrangTua: "Dewi Anggraini" },
  { kelompok: "BAYI", nama: "Raffa Alfarizi", jenisKelamin: "LAKI_LAKI", usiaTahun: 0, usiaBulan: 7, usiaHari: 15, dusun: "Kenanga", rt: "03", namaOrangTua: "Wulandari" },
  { kelompok: "BAYI", nama: "Kayla Humaira", jenisKelamin: "PEREMPUAN", usiaTahun: 0, usiaBulan: 10, usiaHari: 4, dusun: "Cempaka", rt: "01", namaOrangTua: "Fitri Handayani" },

  // 3 Balita 12-18 bulan (masih layak imunisasi <= 18 bln)
  { kelompok: "BALITA_IMUNISASI", nama: "Bagas Mahendra", jenisKelamin: "LAKI_LAKI", usiaTahun: 1, usiaBulan: 1, usiaHari: 10, dusun: "Dahlia", rt: "02", namaOrangTua: "Sri Wahyuni" },
  { kelompok: "BALITA_IMUNISASI", nama: "Salsabila Kirana", jenisKelamin: "PEREMPUAN", usiaTahun: 1, usiaBulan: 3, usiaHari: 6, dusun: "Mawar", rt: "04", namaOrangTua: "Yuni Kartika" },
  { kelompok: "BALITA_IMUNISASI", nama: "Daffa Ramadhan", jenisKelamin: "LAKI_LAKI", usiaTahun: 1, usiaBulan: 5, usiaHari: 2, dusun: "Melati", rt: "01", namaOrangTua: "Indah Permata" },

  // 4 Balita 2-4 tahun (kunjungan umum balita)
  { kelompok: "BALITA_UMUM", nama: "Alika Putri Ramadhani", jenisKelamin: "PEREMPUAN", usiaTahun: 2, usiaBulan: 4, dusun: "Kenanga", rt: "02", namaOrangTua: "Siti Aminah" },
  { kelompok: "BALITA_UMUM", nama: "Fathan Akbar Nugroho", jenisKelamin: "LAKI_LAKI", usiaTahun: 3, usiaBulan: 1, dusun: "Cempaka", rt: "03", namaOrangTua: "Lestari Ningsih" },
  { kelompok: "BALITA_UMUM", nama: "Zahra Aulia Rahma", jenisKelamin: "PEREMPUAN", usiaTahun: 3, usiaBulan: 9, dusun: "Dahlia", rt: "01", namaOrangTua: "Nur Hidayah" },
  { kelompok: "BALITA_UMUM", nama: "Gilang Saputra", jenisKelamin: "LAKI_LAKI", usiaTahun: 4, usiaBulan: 5, dusun: "Flamboyan", rt: "02", namaOrangTua: "Endang Susilowati" },

  // 4 Anak 6-12 tahun
  { kelompok: "ANAK", nama: "Aisyah Nur Fadilah", jenisKelamin: "PEREMPUAN", usiaTahun: 6, usiaBulan: 7, dusun: "Mawar", rt: "03", namaOrangTua: "Budi Santoso" },
  { kelompok: "ANAK", nama: "Rizky Aditya Pratama", jenisKelamin: "LAKI_LAKI", usiaTahun: 8, usiaBulan: 2, dusun: "Melati", rt: "04", namaOrangTua: "Hendra Wijaya" },
  { kelompok: "ANAK", nama: "Nadia Kusuma Dewi", jenisKelamin: "PEREMPUAN", usiaTahun: 9, usiaBulan: 10, dusun: "Kenanga", rt: "01", namaOrangTua: "Agus Setiawan" },
  { kelompok: "ANAK", nama: "Dimas Fajar Kurniawan", jenisKelamin: "LAKI_LAKI", usiaTahun: 11, usiaBulan: 5, dusun: "Cempaka", rt: "02", namaOrangTua: "Slamet Riyadi" },

  // 3 Remaja 13-17 tahun
  { kelompok: "REMAJA", nama: "Putri Maharani", jenisKelamin: "PEREMPUAN", usiaTahun: 14, usiaBulan: 3, dusun: "Dahlia", rt: "03", namaOrangTua: "Wahyu Hidayat" },
  { kelompok: "REMAJA", nama: "Fajar Maulana", jenisKelamin: "LAKI_LAKI", usiaTahun: 15, usiaBulan: 8, dusun: "Flamboyan", rt: "01", namaOrangTua: "Eko Prasetyo" },
  { kelompok: "REMAJA", nama: "Tiara Anindita", jenisKelamin: "PEREMPUAN", usiaTahun: 16, usiaBulan: 11, dusun: "Mawar", rt: "02", namaOrangTua: "Joko Susilo" },

  // 8 Ibu Hamil ANC (Trimester 1, 2, 3; termasuk KEK, Kurus, Gemuk, HPL dekat, multipara)
  { kelompok: "IBU_HAMIL", nama: "Sari Wulandari", jenisKelamin: "PEREMPUAN", usiaTahun: 24, usiaBulan: 4, dusun: "Melati", rt: "03", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Anisa Rahmawati", jenisKelamin: "PEREMPUAN", usiaTahun: 26, usiaBulan: 9, dusun: "Kenanga", rt: "04", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Ratna Puspita Sari", jenisKelamin: "PEREMPUAN", usiaTahun: 29, usiaBulan: 2, dusun: "Cempaka", rt: "01", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Dian Kartika Putri", jenisKelamin: "PEREMPUAN", usiaTahun: 31, usiaBulan: 6, dusun: "Dahlia", rt: "02", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Lina Marlina", jenisKelamin: "PEREMPUAN", usiaTahun: 23, usiaBulan: 1, dusun: "Flamboyan", rt: "03", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Mega Novitasari", jenisKelamin: "PEREMPUAN", usiaTahun: 27, usiaBulan: 5, dusun: "Mawar", rt: "01", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Yulia Permatasari", jenisKelamin: "PEREMPUAN", usiaTahun: 33, usiaBulan: 10, dusun: "Melati", rt: "02", namaOrangTua: null },
  { kelompok: "IBU_HAMIL", nama: "Novianti Rahayu", jenisKelamin: "PEREMPUAN", usiaTahun: 28, usiaBulan: 7, dusun: "Kenanga", rt: "02", namaOrangTua: null },

  // 6 Peserta KB (6 metode berbeda)
  { kelompok: "AKSEPTOR_KB", nama: "Rini Susanti", jenisKelamin: "PEREMPUAN", usiaTahun: 28, usiaBulan: 3, dusun: "Cempaka", rt: "04", namaOrangTua: null },
  { kelompok: "AKSEPTOR_KB", nama: "Eka Purnamasari", jenisKelamin: "PEREMPUAN", usiaTahun: 32, usiaBulan: 8, dusun: "Dahlia", rt: "01", namaOrangTua: null },
  { kelompok: "AKSEPTOR_KB", nama: "Widiastuti", jenisKelamin: "PEREMPUAN", usiaTahun: 25, usiaBulan: 11, dusun: "Flamboyan", rt: "02", namaOrangTua: null },
  { kelompok: "AKSEPTOR_KB", nama: "Tri Handayani", jenisKelamin: "PEREMPUAN", usiaTahun: 34, usiaBulan: 4, dusun: "Mawar", rt: "03", namaOrangTua: null },
  { kelompok: "AKSEPTOR_KB", nama: "Kartini Ningsih", jenisKelamin: "PEREMPUAN", usiaTahun: 36, usiaBulan: 1, dusun: "Melati", rt: "04", namaOrangTua: null },
  { kelompok: "AKSEPTOR_KB", nama: "Desi Ratnasari", jenisKelamin: "PEREMPUAN", usiaTahun: 30, usiaBulan: 6, dusun: "Kenanga", rt: "03", namaOrangTua: null },

  // 6 Dewasa Umum (3 laki-laki, 3 perempuan)
  { kelompok: "DEWASA", nama: "Ahmad Fauzi", jenisKelamin: "LAKI_LAKI", usiaTahun: 35, usiaBulan: 2, dusun: "Cempaka", rt: "02", namaOrangTua: null },
  { kelompok: "DEWASA", nama: "Surya Darmawan", jenisKelamin: "LAKI_LAKI", usiaTahun: 42, usiaBulan: 7, dusun: "Dahlia", rt: "03", namaOrangTua: null },
  { kelompok: "DEWASA", nama: "Teguh Wibowo", jenisKelamin: "LAKI_LAKI", usiaTahun: 48, usiaBulan: 5, dusun: "Flamboyan", rt: "04", namaOrangTua: null },
  { kelompok: "DEWASA", nama: "Siti Rahmawati", jenisKelamin: "PEREMPUAN", usiaTahun: 39, usiaBulan: 9, dusun: "Mawar", rt: "04", namaOrangTua: null },
  { kelompok: "DEWASA", nama: "Sri Mulyani", jenisKelamin: "PEREMPUAN", usiaTahun: 46, usiaBulan: 3, dusun: "Melati", rt: "01", namaOrangTua: null },
  { kelompok: "DEWASA", nama: "Lilik Suryani", jenisKelamin: "PEREMPUAN", usiaTahun: 53, usiaBulan: 11, dusun: "Kenanga", rt: "01", namaOrangTua: null },

  // 3 Lansia >= 60 tahun
  { kelompok: "LANSIA", nama: "Sutrisno Hadi", jenisKelamin: "LAKI_LAKI", usiaTahun: 64, usiaBulan: 4, dusun: "Cempaka", rt: "03", namaOrangTua: null },
  { kelompok: "LANSIA", nama: "Suparmi", jenisKelamin: "PEREMPUAN", usiaTahun: 68, usiaBulan: 8, dusun: "Dahlia", rt: "04", namaOrangTua: null },
  { kelompok: "LANSIA", nama: "Ponirah", jenisKelamin: "PEREMPUAN", usiaTahun: 72, usiaBulan: 2, dusun: "Flamboyan", rt: "01", namaOrangTua: null },
];

export interface HasilGeneratePasien {
  patients: DummyPatient[];
  pregnancyHistories: DummyPregnancyHistory[];
}

export function generateDataPasien(todayYmd: string): HasilGeneratePasien {
  const patients: DummyPatient[] = SPESIFIKASI_PASIEN.map((sp, idx) => {
    const nomorTelepon = `08120000${String(idx + 1).padStart(4, "0")}`;
    const tanggalDaftarYmd = tambahHariYmd(todayYmd, -(90 - idx));
    return {
      id: buatUuidDeterministik("patient", idx + 1),
      kelompok: sp.kelompok,
      nama: sp.nama,
      tanggalLahirYmd: tanggalLahirDariUsia(
        todayYmd,
        sp.usiaTahun,
        sp.usiaBulan ?? 0,
        sp.usiaHari ?? 0,
      ),
      jenisKelamin: sp.jenisKelamin,
      alamat: `Dusun ${sp.dusun} RT ${sp.rt}/RW 02, Desa Contoh`,
      telepon: nomorTelepon,
      namaOrangTua: sp.namaOrangTua,
      aktif: true,
      userId: null,
      createdAt: buatTimestampWib(tanggalDaftarYmd, 8 + (idx % 4), (idx * 7) % 60),
    };
  });

  const tahunSekarang = Number(todayYmd.slice(0, 4));
  const ibuHamil = patients.filter((p) => p.kelompok === "IBU_HAMIL");
  const akseptorKb = patients.filter((p) => p.kelompok === "AKSEPTOR_KB");

  // Riwayat kehamilan untuk minimal 2 ibu hamil (menghasilkan variasi GPA) + 1 peserta KB
  const pregnancyHistories: DummyPregnancyHistory[] = [
    // Ibu hamil #3 (Ratna Puspita Sari) -> G3 P1 A1
    {
      id: buatUuidDeterministik("preg-hist", 1),
      patientId: ibuHamil[2].id,
      tahun: tahunSekarang - 4,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 39,
      kembar: false,
      beratLahirGram: 3150,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
    {
      id: buatUuidDeterministik("preg-hist", 2),
      patientId: ibuHamil[2].id,
      tahun: tahunSekarang - 2,
      hasil: "KEGUGURAN",
      usiaKehamilanMinggu: 10,
      kembar: false,
      beratLahirGram: null,
      caraPersalinan: null,
      penolong: "DOKTER",
      masalah: "Keguguran spontan trimester pertama",
    },
    // Ibu hamil #4 (Dian Kartika Putri) -> G4 P3 A0 (termasuk riwayat SC)
    {
      id: buatUuidDeterministik("preg-hist", 3),
      patientId: ibuHamil[3].id,
      tahun: tahunSekarang - 7,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 38,
      kembar: false,
      beratLahirGram: 3000,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
    {
      id: buatUuidDeterministik("preg-hist", 4),
      patientId: ibuHamil[3].id,
      tahun: tahunSekarang - 4,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 40,
      kembar: false,
      beratLahirGram: 3450,
      caraPersalinan: "SECTIO_CAESAREA",
      penolong: "DOKTER",
      masalah: "Letak sungsang",
    },
    {
      id: buatUuidDeterministik("preg-hist", 5),
      patientId: ibuHamil[3].id,
      tahun: tahunSekarang - 2,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 39,
      kembar: false,
      beratLahirGram: 3200,
      caraPersalinan: "SECTIO_CAESAREA",
      penolong: "DOKTER",
      masalah: null,
    },
    // Ibu hamil #7 (Yulia Permatasari, HPL dekat) -> G3 P2 A0
    {
      id: buatUuidDeterministik("preg-hist", 6),
      patientId: ibuHamil[6].id,
      tahun: tahunSekarang - 6,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 39,
      kembar: false,
      beratLahirGram: 3100,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
    {
      id: buatUuidDeterministik("preg-hist", 7),
      patientId: ibuHamil[6].id,
      tahun: tahunSekarang - 3,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 38,
      kembar: false,
      beratLahirGram: 2950,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
    // Akseptor KB #2 (Eka Purnamasari) -> P2 A0
    {
      id: buatUuidDeterministik("preg-hist", 8),
      patientId: akseptorKb[1].id,
      tahun: tahunSekarang - 5,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 39,
      kembar: false,
      beratLahirGram: 3250,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
    {
      id: buatUuidDeterministik("preg-hist", 9),
      patientId: akseptorKb[1].id,
      tahun: tahunSekarang - 2,
      hasil: "LAHIR_HIDUP",
      usiaKehamilanMinggu: 40,
      kembar: false,
      beratLahirGram: 3300,
      caraPersalinan: "NORMAL",
      penolong: "BIDAN",
      masalah: null,
    },
  ];

  return { patients, pregnancyHistories };
}
