import {
  formatUtcToYmd,
  hitungHplNaegele,
  hitungUsiaKehamilan,
} from "@/lib/pregnancy";
import { hitungSaranTanggalKembali } from "@/lib/kb";
import { buatSnapshotKunjungan } from "@/lib/queries/revisi-kunjungan";
import type {
  DummyAncRecord,
  DummyGeneralExamRecord,
  DummyImmunizationRecord,
  DummyKbRecord,
  DummyMedicalRecord,
  DummyMedicalRecordRevision,
  DummyMedicine,
  DummyPatient,
  DummyRecordMedicine,
  DummyStockBatch,
  DummyStockMovement,
  DummyVaccineDose,
} from "./types";
import {
  buatTimestampWib,
  buatUuidDeterministik,
  bulat1,
  daftarHariKerjaLampau,
  geserDariMinggu,
  tambahHariYmd,
} from "./helpers";
import { StokAllocator } from "./stok-allocator";
import { KASUS_UMUM } from "./data-kunjungan-umum";
import {
  PROFIL_IBU_HAMIL,
  RENCANA_IMUNISASI_PER_ANAK,
  RENCANA_KB,
} from "./data-kunjungan-rencana";

export interface HasilGenerateKunjungan {
  medicalRecords: DummyMedicalRecord[];
  ancRecords: DummyAncRecord[];
  immunizationRecords: DummyImmunizationRecord[];
  vaccineDoses: DummyVaccineDose[];
  kbRecords: DummyKbRecord[];
  generalExamRecords: DummyGeneralExamRecord[];
  recordMedicines: DummyRecordMedicine[];
  revisions: DummyMedicalRecordRevision[];
}

export function generateDataKunjungan(
  todayYmd: string,
  patients: DummyPatient[],
  medicines: DummyMedicine[],
  stockBatches: DummyStockBatch[],
  stockMovements: DummyStockMovement[],
  bidanProfileId: string | null,
): HasilGenerateKunjungan {
  const allocator = new StokAllocator(medicines, stockBatches, stockMovements, todayYmd);
  const medicalRecords: DummyMedicalRecord[] = [];
  const ancRecords: DummyAncRecord[] = [];
  const immunizationRecords: DummyImmunizationRecord[] = [];
  const vaccineDoses: DummyVaccineDose[] = [];
  const kbRecords: DummyKbRecord[] = [];
  const generalExamRecords: DummyGeneralExamRecord[] = [];
  const revisions: DummyMedicalRecordRevision[] = [];

  let recCounter = 1;
  let doseCounter = 1;
  let revCounter = 1;

  const tanggalKerjaLampau = (offsetHari: number): string => {
    const raw = tambahHariYmd(todayYmd, -offsetHari);
    const geser = geserDariMinggu(raw, -1);
    return geser >= todayYmd ? geserDariMinggu(tambahHariYmd(todayYmd, -1), -1) : geser;
  };

  // 1. ANC (22 kunjungan)
  const ibuHamil = patients.filter((p) => p.kelompok === "IBU_HAMIL");
  ibuHamil.forEach((pasien, idx) => {
    const profil = PROFIL_IBU_HAMIL[idx];
    const hphtYmd = tambahHariYmd(todayYmd, -profil.hphtOffsetHari);
    const hplYmd = formatUtcToYmd(hitungHplNaegele(hphtYmd));

    profil.hariKunjunganOffset.forEach((offset, kIdx) => {
      const recId = buatUuidDeterministik("record", recCounter++);
      const tanggalYmd = tanggalKerjaLampau(offset);
      const waktu = buatTimestampWib(tanggalYmd, 8 + ((idx + kIdx) % 4), 10 + ((idx * 7) % 45));
      const usiaMgg = hitungUsiaKehamilan(hphtYmd, tanggalYmd).minggu;
      const bbKg = bulat1(profil.bbAwalKg + kIdx * 0.6);

      const record: DummyMedicalRecord = {
        id: recId,
        patientId: pasien.id,
        jenis: "ANC",
        tanggalYmd,
        tanggal: waktu,
        keluhan: usiaMgg < 14 ? "Mual ringan di pagi hari, kontrol kehamilan rutin." : usiaMgg < 28 ? "Kontrol kehamilan rutin, gerakan janin aktif." : "Kontrol kehamilan trimester 3, punggung agak pegal.",
        tindakan: "Pemeriksaan antenatal lengkap, konseling gizi dan tanda bahaya kehamilan.",
        catatan: profil.lilaCm < 23.5 ? "Risiko KEK terdeteksi, dianjurkan PMT dan pemantauan berat badan." : "Kondisi ibu dan janin baik.",
        createdAt: waktu,
      };
      medicalRecords.push(record);

      const anc: DummyAncRecord = {
        recordId: recId,
        hphtYmd,
        hplYmd,
        usiaKehamilanMinggu: usiaMgg,
        sistolik: profil.sistolik + (kIdx === 2 ? 2 : 0),
        diastolik: profil.diastolik,
        beratBadanKg: bbKg,
        tinggiBadanCm: profil.tbCm,
        lilaCm: profil.lilaCm,
        statusTd: profil.statusTd,
        tinggiFundusCm: usiaMgg >= 20 ? bulat1(Math.max(16, usiaMgg - 2)) : null,
        djj: usiaMgg >= 16 ? 138 + ((idx * 3 + kIdx * 2) % 12) : null,
      };
      ancRecords.push(anc);

      const obatDiberikan: DummyRecordMedicine[] = [
        allocator.berikanObat(recId, { kodeObat: "FE", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet malam hari" }, waktu),
      ];
      if (usiaMgg < 14) {
        obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "ASFOL", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet pagi hari" }, waktu));
        if (idx === 0 || (idx === 1 && kIdx === 0)) {
          obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "VITB6", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "2x1 tablet bila mual" }, waktu));
        }
      } else {
        obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "KALK", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet siang hari" }, waktu));
      }

      if (bidanProfileId && idx === 2 && kIdx === profil.hariKunjunganOffset.length - 1) {
        revisions.push({
          id: buatUuidDeterministik("revision", revCounter++),
          recordId: recId,
          diubahOlehId: bidanProfileId,
          diubahPada: buatTimestampWib(tanggalYmd, 15, 20),
          alasan: "Koreksi pencatatan tekanan darah sistolik setelah pemeriksaan ulang.",
          snapshotSebelum: buatSnapshotKunjungan({ ...record, anc: { ...anc, hpht: hphtYmd, hpl: hplYmd, sistolik: anc.sistolik - 6 }, obat: obatDiberikan }),
        });
      }
    });
  });

  // 2. IMUNISASI (14 kunjungan)
  const anakImunisasi = patients.filter((p) => p.kelompok === "BAYI" || p.kelompok === "BALITA_IMUNISASI");
  anakImunisasi.forEach((pasien, idx) => {
    RENCANA_IMUNISASI_PER_ANAK[idx].forEach((r, rIdx) => {
      const recId = buatUuidDeterministik("record", recCounter++);
      const tanggalYmd = tanggalKerjaLampau(r.offsetHari);
      const waktu = buatTimestampWib(tanggalYmd, 9 + (idx % 3), 15 + ((rIdx * 13) % 40));

      medicalRecords.push({
        id: recId,
        patientId: pasien.id,
        jenis: "IMUNISASI",
        tanggalYmd,
        tanggal: waktu,
        keluhan: "Kunjungan imunisasi rutin sesuai jadwal buku KIA.",
        tindakan: `Pemberian imunisasi ${r.doses.map((d) => `${d.jenisVaksin} dosis ${d.dosisKe}`).join(" dan ")}, pemantauan KIPI 15 menit.`,
        catatan: "Anak dalam kondisi sehat, tidak demam sebelum penyuntikan.",
        createdAt: waktu,
      });

      immunizationRecords.push({
        recordId: recId,
        jenisVaksin: r.doses.map((d) => d.jenisVaksin).join(", "),
        beratBadanKg: r.bbKg,
        tinggiBadanCm: r.tbCm,
        lingkarKepalaCm: r.lkCm,
        tanggalBerikutnyaYmd: r.berikutnyaDeltaHari !== null ? geserDariMinggu(tambahHariYmd(todayYmd, r.berikutnyaDeltaHari), 1) : null,
      });

      for (const d of r.doses) {
        vaccineDoses.push({ id: buatUuidDeterministik("vaccine-dose", doseCounter++), recordId: recId, jenisVaksin: d.jenisVaksin, dosisKe: d.dosisKe });
      }
      if (r.beriSirup) allocator.berikanObat(recId, { kodeObat: "PCT_SYR", jumlahNilai: "1", satuanInput: "Botol", aturanPakai: "3x2,5 ml bila demam pascaimunisasi" }, waktu);
      if (r.beriVitA) allocator.berikanObat(recId, { kodeObat: r.beriVitA, jumlahNilai: "1", satuanInput: "Kapsul", aturanPakai: "Diminum langsung di tempat praktik" }, waktu);
    });
  });

  // 3. KB (12 kunjungan)
  const kandidatKb = [
    ...patients.filter((p) => p.kelompok === "AKSEPTOR_KB"),
    ...patients.filter((p) => p.kelompok === "DEWASA" && p.jenisKelamin === "PEREMPUAN"),
  ];
  RENCANA_KB.forEach((r, idx) => {
    const pasien = kandidatKb[r.pasienIndex];
    const recId = buatUuidDeterministik("record", recCounter++);
    const tanggalYmd = tanggalKerjaLampau(r.offsetHari);
    const waktu = buatTimestampWib(tanggalYmd, 10 + (idx % 4), 5 + ((idx * 11) % 50));

    medicalRecords.push({
      id: recId,
      patientId: pasien.id,
      jenis: "KB",
      tanggalYmd,
      tanggal: waktu,
      keluhan: r.statusAkseptor === "CABUT" ? "Ingin melepas alat kontrasepsi implan karena rencana hamil." : `Layanan KB ${r.metode} (${r.statusAkseptor.toLowerCase().replace("_", " ")}).`,
      tindakan: `Konseling KB, penapisan kelayakan medis, layanan metode ${r.metode}.`,
      catatan: "Tekanan darah baik, efek samping tidak ada.",
      createdAt: waktu,
    });
    kbRecords.push({
      recordId: recId,
      metode: r.metode,
      statusAkseptor: r.statusAkseptor,
      sistolik: r.sistolik,
      diastolik: r.diastolik,
      beratBadanKg: r.bbKg,
      tanggalKembaliYmd: hitungSaranTanggalKembali(r.metode, tanggalYmd, r.statusAkseptor),
      hphtTerakhirYmd: tambahHariYmd(tanggalYmd, -(10 + (idx % 12))),
      dipastikanTidakHamil: true,
    });
    if (r.resep) allocator.berikanObat(recId, r.resep, waktu);
  });

  // 4. UMUM (44 kunjungan)
  const hariKerja = daftarHariKerjaLampau(todayYmd, 44);
  const pasienUmum = patients.filter(
    (p) => p.kelompok === "BALITA_UMUM" || p.kelompok === "ANAK" || p.kelompok === "REMAJA" || p.kelompok === "DEWASA" || p.kelompok === "LANSIA",
  );

  for (let i = 0; i < 44; i++) {
    const pasien = pasienUmum[i % pasienUmum.length];
    const tanggalYmd = hariKerja[Math.floor((i * hariKerja.length) / 44)];
    const waktu = buatTimestampWib(tanggalYmd, 8 + ((i * 3) % 8), (i * 13) % 55);
    const recId = buatUuidDeterministik("record", recCounter++);
    const isAnak = pasien.kelompok === "BALITA_UMUM" || pasien.kelompok === "ANAK";
    const template = KASUS_UMUM[i % KASUS_UMUM.length];

    const record: DummyMedicalRecord = {
      id: recId,
      patientId: pasien.id,
      jenis: "UMUM",
      tanggalYmd,
      tanggal: waktu,
      keluhan: template.keluhan,
      tindakan: template.tindakan,
      catatan: template.catatan,
      createdAt: waktu,
    };
    medicalRecords.push(record);

    const general: DummyGeneralExamRecord = {
      recordId: recId,
      sistolik: isAnak ? null : template.sistolikDewasa + (pasien.kelompok === "LANSIA" ? 10 : 0),
      diastolik: isAnak ? null : template.diastolikDewasa + (pasien.kelompok === "LANSIA" ? 4 : 0),
      suhuC: template.suhuC,
      nadi: isAnak ? 98 + (i % 10) : template.nadiDewasa,
      napas: isAnak ? 24 + (i % 4) : template.napasDewasa,
      beratBadanKg: pasien.kelompok === "BALITA_UMUM" ? 13.5 + (i % 4) : pasien.kelompok === "ANAK" ? 24.0 + (i % 8) : pasien.kelompok === "REMAJA" ? 46.0 + (i % 7) : 58.0 + (i % 12),
      diagnosis: template.diagnosis,
    };
    generalExamRecords.push(general);

    const obatDiberikan: DummyRecordMedicine[] = [];
    if (i === 5 || i === 19) {
      obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "ASMEF", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "3x1 tablet sesudah makan bila nyeri" }, waktu));
    } else if (i === 11) {
      obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "PCT_STRIP", jumlahNilai: "10", satuanInput: "Tablet", kurangiStokManual: 1, aturanPakai: "3x1 tablet sesudah makan" }, waktu));
    } else if (i === 17 || i === 29) {
      obatDiberikan.push(allocator.berikanObat(recId, { kodeObat: "AMOX_KAP", jumlahNilai: "15", satuanInput: "Kapsul", aturanPakai: "3x1 kapsul sesudah makan habiskan" }, waktu));
    } else {
      for (const resep of isAnak ? template.resepAnak : template.resepDewasa) {
        obatDiberikan.push(allocator.berikanObat(recId, resep, waktu));
      }
    }

    if (bidanProfileId && i === 30) {
      revisions.push({
        id: buatUuidDeterministik("revision", revCounter++),
        recordId: recId,
        diubahOlehId: bidanProfileId,
        diubahPada: buatTimestampWib(tanggalYmd, 16, 10),
        alasan: "Pembaruan diagnosis setelah hasil pemeriksaan fisik dicatat lengkap.",
        snapshotSebelum: buatSnapshotKunjungan({ ...record, umum: { ...general, diagnosis: "Observasi febris hari ke-2" }, obat: obatDiberikan }),
      });
    }
  }

  // 5. Satu transaksi KOREKSI stok (Oralit 3 sachet rusak saat stok opname)
  allocator.catatKoreksiKeluar(
    "ORALIT",
    3,
    "Penyesuaian hasil stok opname bulanan (3 sachet kemasan bocor)",
    buatTimestampWib(tanggalKerjaLampau(5), 16, 30),
  );

  return {
    medicalRecords,
    ancRecords,
    immunizationRecords,
    vaccineDoses,
    kbRecords,
    generalExamRecords,
    recordMedicines: allocator.recordMedicines,
    revisions,
  };
}
