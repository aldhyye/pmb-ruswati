import { bolehAnc, bolehImunisasi, bolehKb } from "@/lib/kelayakan";
import { bisaBooking } from "@/lib/booking/aturan";
import type { JenisKunjungan, StatusBooking } from "@/generated/prisma/client";
import type {
  DummyAppointment,
  DummyMedicalRecord,
  DummyPatient,
} from "./types";
import {
  buatTimestampWib,
  buatUuidDeterministik,
  daftarHariKerjaLampau,
  daftarHariKerjaMendatang,
  tambahHariYmd,
} from "./helpers";

const KELUHAN_JANJI: Record<JenisKunjungan, string> = {
  ANC: "Kontrol kehamilan rutin dan pemeriksaan denyut jantung janin.",
  IMUNISASI: "Jadwal imunisasi lanjutan sesuai buku KIA.",
  KB: "Kontrol dan layanan KB rutin sesuai jadwal kembali.",
  UMUM: "Pemeriksaan kesehatan umum dan konsultasi keluhan ringan.",
};

export function generateDataJanji(
  todayYmd: string,
  patients: DummyPatient[],
  medicalRecords: DummyMedicalRecord[],
): DummyAppointment[] {
  const appointments: DummyAppointment[] = [];
  let appCounter = 1;

  // 1. Janji lampau SELESAI (10 janji cocok persis dengan pasien + tanggal + jenis kunjungan aktual)
  const recUntukSelesai = [
    ...medicalRecords.filter((r) => r.jenis === "ANC").slice(-3),
    ...medicalRecords.filter((r) => r.jenis === "IMUNISASI").slice(-2),
    ...medicalRecords.filter((r) => r.jenis === "KB").slice(-2),
    ...medicalRecords.filter((r) => r.jenis === "UMUM").slice(-3),
  ];

  const dipakaiPasienTanggal = new Set<string>();

  for (const rec of recUntukSelesai) {
    const key = `${rec.patientId}|${rec.tanggalYmd}`;
    if (dipakaiPasienTanggal.has(key)) continue;
    dipakaiPasienTanggal.add(key);

    appointments.push({
      id: buatUuidDeterministik("appointment", appCounter++),
      patientId: rec.patientId,
      tanggalYmd: rec.tanggalYmd,
      keluhan: KELUHAN_JANJI[rec.jenis],
      status: "SELESAI",
      alasanTolak: null,
      jenis: rec.jenis,
      createdAt: buatTimestampWib(tambahHariYmd(rec.tanggalYmd, -3), 10, 15),
    });
  }

  // 2. Janji lampau BATAL (2) & DITOLAK (2) — 0 janji lampau MENUNGGU/DIKONFIRMASI
  const hariLampau = daftarHariKerjaLampau(todayYmd, 25);
  const dewasa = patients.filter((p) => p.kelompok === "DEWASA");
  const lansia = patients.filter((p) => p.kelompok === "LANSIA");

  const janjiTerminalLampau: Array<{
    patient: DummyPatient;
    tanggalYmd: string;
    status: "BATAL" | "DITOLAK";
    jenis: JenisKunjungan;
    alasanTolak: string;
  }> = [
    {
      patient: dewasa[0],
      tanggalYmd: hariLampau[3],
      status: "BATAL",
      jenis: "UMUM",
      alasanTolak: "Pasien berhalangan hadir karena keperluan keluarga mendadak.",
    },
    {
      patient: dewasa[1],
      tanggalYmd: hariLampau[8],
      status: "BATAL",
      jenis: "UMUM",
      alasanTolak: "Jadwal dibatalkan oleh pasien dan dijadwalkan ulang pekan depan.",
    },
    {
      patient: lansia[0],
      tanggalYmd: hariLampau[12],
      status: "DITOLAK",
      jenis: "UMUM",
      alasanTolak: "Kuota pemeriksaan pada tanggal tersebut sudah terisi penuh.",
    },
    {
      patient: dewasa[2],
      tanggalYmd: hariLampau[15],
      status: "DITOLAK",
      jenis: "UMUM",
      alasanTolak: "Bidan sedang mengikuti pelatihan dinas, silakan pilih tanggal berikutnya.",
    },
  ];

  for (const item of janjiTerminalLampau) {
    appointments.push({
      id: buatUuidDeterministik("appointment", appCounter++),
      patientId: item.patient.id,
      tanggalYmd: item.tanggalYmd,
      keluhan: KELUHAN_JANJI[item.jenis],
      status: item.status,
      alasanTolak: item.alasanTolak,
      jenis: item.jenis,
      createdAt: buatTimestampWib(tambahHariYmd(item.tanggalYmd, -2), 14, 20),
    });
  }

  // 3. Janji MENDATANG (16 janji: 9 DIKONFIRMASI, 7 MENUNGGU) pada H+1 s/d H+14 Senin-Sabtu
  const hariMendatang = daftarHariKerjaMendatang(todayYmd, 14);
  const ibuHamil = patients.filter((p) => p.kelompok === "IBU_HAMIL");
  const bayiBalitaImun = patients.filter(
    (p) => p.kelompok === "BAYI" || p.kelompok === "BALITA_IMUNISASI",
  );
  const akseptorKb = patients.filter((p) => p.kelompok === "AKSEPTOR_KB");
  const anakUmum = patients.filter(
    (p) => p.kelompok === "BALITA_UMUM" || p.kelompok === "ANAK",
  );

  const rencanaMendatang: Array<{
    patient: DummyPatient;
    hariIdx: number;
    jenis: JenisKunjungan;
    status: Extract<StatusBooking, "DIKONFIRMASI" | "MENUNGGU">;
  }> = [
    // Hari kerja terdekat (H+1 / index 0): 3 dikonfirmasi + 2 menunggu
    { patient: ibuHamil[6], hariIdx: 0, jenis: "ANC", status: "DIKONFIRMASI" },
    { patient: bayiBalitaImun[0], hariIdx: 0, jenis: "IMUNISASI", status: "DIKONFIRMASI" },
    { patient: akseptorKb[0], hariIdx: 0, jenis: "KB", status: "DIKONFIRMASI" },
    { patient: ibuHamil[2], hariIdx: 0, jenis: "ANC", status: "MENUNGGU" },
    { patient: dewasa[0], hariIdx: 0, jenis: "UMUM", status: "MENUNGGU" },
    // Hari kerja ke-2 (index 1): 2 dikonfirmasi + 2 menunggu
    { patient: ibuHamil[5], hariIdx: 1, jenis: "ANC", status: "DIKONFIRMASI" },
    { patient: akseptorKb[2], hariIdx: 1, jenis: "KB", status: "DIKONFIRMASI" },
    { patient: bayiBalitaImun[1], hariIdx: 1, jenis: "IMUNISASI", status: "MENUNGGU" },
    { patient: lansia[1], hariIdx: 1, jenis: "UMUM", status: "MENUNGGU" },
    // Hari kerja ke-4 (index 3): 2 dikonfirmasi + 1 menunggu
    { patient: ibuHamil[3], hariIdx: 3, jenis: "ANC", status: "DIKONFIRMASI" },
    { patient: bayiBalitaImun[2], hariIdx: 3, jenis: "IMUNISASI", status: "DIKONFIRMASI" },
    { patient: anakUmum[0], hariIdx: 3, jenis: "UMUM", status: "MENUNGGU" },
    // Hari kerja ke-6 (index 5): 1 dikonfirmasi + 1 menunggu
    { patient: ibuHamil[0], hariIdx: 5, jenis: "ANC", status: "DIKONFIRMASI" },
    { patient: akseptorKb[5], hariIdx: 5, jenis: "KB", status: "MENUNGGU" },
    // Hari kerja ke-9 (index 8): 1 dikonfirmasi + 1 menunggu
    { patient: ibuHamil[4], hariIdx: 8, jenis: "ANC", status: "DIKONFIRMASI" },
    { patient: dewasa[3], hariIdx: 8, jenis: "UMUM", status: "MENUNGGU" },
  ];

  const terkonfirmasiPerHari = new Map<string, number>();
  const menungguPerHari = new Map<string, number>();
  const aktifPerPasien = new Map<string, number>();
  const aktifPasienTanggal = new Set<string>();

  for (let i = 0; i < rencanaMendatang.length; i++) {
    const item = rencanaMendatang[i];
    const tanggalYmd = hariMendatang[item.hariIdx % hariMendatang.length];

    // Pastikan lolos kelayakan layanan
    if (item.jenis === "ANC" && !bolehAnc({ jenisKelamin: item.patient.jenisKelamin, tanggalLahir: item.patient.tanggalLahirYmd }, tanggalYmd)) {
      throw new Error(`Pasien ${item.patient.nama} tidak layak ANC pada ${tanggalYmd}`);
    }
    if (item.jenis === "KB" && !bolehKb({ jenisKelamin: item.patient.jenisKelamin, tanggalLahir: item.patient.tanggalLahirYmd }, tanggalYmd)) {
      throw new Error(`Pasien ${item.patient.nama} tidak layak KB pada ${tanggalYmd}`);
    }
    if (item.jenis === "IMUNISASI" && !bolehImunisasi({ tanggalLahir: item.patient.tanggalLahirYmd }, tanggalYmd)) {
      throw new Error(`Pasien ${item.patient.nama} tidak layak Imunisasi pada ${tanggalYmd}`);
    }

    const terk = terkonfirmasiPerHari.get(tanggalYmd) ?? 0;
    const menu = menungguPerHari.get(tanggalYmd) ?? 0;
    const cek = bisaBooking({
      tanggal: tanggalYmd,
      hariIni: todayYmd,
      hariBuka: "1,2,3,4,5,6",
      maksHari: 14,
      tutup: false,
      terkonfirmasi: terk,
      menunggu: menu,
      kuota: 10,
    });
    if (!cek.ok) {
      throw new Error(`Janji temu ${tanggalYmd} gagal validasi bisaBooking: ${cek.pesan}`);
    }

    const ptKey = `${item.patient.id}|${tanggalYmd}`;
    if (aktifPasienTanggal.has(ptKey)) {
      throw new Error(`Duplikat janji aktif pasien ${item.patient.nama} pada ${tanggalYmd}`);
    }
    const jumlahPasien = aktifPerPasien.get(item.patient.id) ?? 0;
    if (jumlahPasien >= 3) {
      throw new Error(`Pasien ${item.patient.nama} melebihi batas 3 janji aktif mendatang`);
    }

    aktifPasienTanggal.add(ptKey);
    aktifPerPasien.set(item.patient.id, jumlahPasien + 1);
    if (item.status === "DIKONFIRMASI") {
      terkonfirmasiPerHari.set(tanggalYmd, terk + 1);
    } else {
      menungguPerHari.set(tanggalYmd, menu + 1);
    }

    appointments.push({
      id: buatUuidDeterministik("appointment", appCounter++),
      patientId: item.patient.id,
      tanggalYmd,
      keluhan: KELUHAN_JANJI[item.jenis],
      status: item.status,
      alasanTolak: null,
      jenis: item.jenis,
      createdAt: buatTimestampWib(tambahHariYmd(todayYmd, -(1 + (i % 3))), 9 + (i % 6), (i * 11) % 55),
    });
  }

  return appointments;
}
