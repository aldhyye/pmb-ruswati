import {
  formatUtcToYmd,
  hitungHplNaegele,
  hitungUsiaKehamilan,
} from "@/lib/pregnancy";
import { hitungImt, isRisikoKek, kategoriImt } from "@/lib/anthropometry";
import { hitungSaranTanggalKembali } from "@/lib/kb";
import { bolehAnc, bolehImunisasi, bolehKb } from "@/lib/kelayakan";
import {
  hitungStokKedaluwarsa,
  hitungStokTersedia,
  statusKedaluwarsa,
  statusStok,
} from "@/lib/stok";
import { bisaBooking } from "@/lib/booking/aturan";
import type {
  ConsistencyCheckItem,
  ConsistencyReport,
  DummyDataset,
} from "./types";
import { adalahHariMinggu, selisihHariYmd } from "./helpers";

export function verifikasiKonsistensiDataset(
  dataset: DummyDataset,
): ConsistencyReport {
  const { todayYmd } = dataset;
  const cek: ConsistencyCheckItem[] = [];
  const tambah = (nama: string, lulus: boolean, detail: string) => {
    cek.push({ nama, lulus, detail });
  };

  // 1. Pasien fiktif & komposisi
  const semuaTanpaUser = dataset.patients.every((p) => p.userId === null);
  const semuaTeleponDummy = dataset.patients.every((p) =>
    /^08120000\d{4}$/.test(p.telepon),
  );
  tambah(
    "Pasien fiktif (>= 35, userId null, telepon dummy)",
    dataset.patients.length >= 35 && semuaTanpaUser && semuaTeleponDummy,
    `${dataset.patients.length} pasien, userId null=${semuaTanpaUser}`,
  );

  // 2. Konsistensi stok obat: medicines.stok === sum(batches.jumlahSisa) === sum(MASUK) - sum(KELUAR)
  let stokKonsisten = true;
  let negatifAda = false;
  let sisaMelebihiAwal = false;
  let jumlahMenipis = 0;
  let jumlahHabis = 0;
  let jumlahBatchHampirExp = 0;
  let jumlahBatchExp = 0;

  for (const med of dataset.medicines) {
    if (med.stok < 0) negatifAda = true;
    const batches = dataset.stockBatches.filter((b) => b.medicineId === med.id);
    let sumBatch = 0;
    for (const b of batches) {
      if (b.jumlahSisa < 0) negatifAda = true;
      if (b.jumlahSisa > b.jumlahAwal) sisaMelebihiAwal = true;
      sumBatch += b.jumlahSisa;
      if (b.jumlahSisa > 0) {
        const stExp = statusKedaluwarsa(b.kedaluwarsaYmd, todayYmd);
        if (stExp === "hampir") jumlahBatchHampirExp++;
        if (stExp === "kedaluwarsa") jumlahBatchExp++;
      }
    }

    const moves = dataset.stockMovements.filter((m) => m.medicineId === med.id);
    const sumMasuk = moves
      .filter((m) => m.tipe === "MASUK")
      .reduce((acc, m) => acc + m.jumlah, 0);
    const sumKeluar = moves
      .filter((m) => m.tipe === "KELUAR")
      .reduce((acc, m) => acc + m.jumlah, 0);

    if (med.stok !== sumBatch || med.stok !== sumMasuk - sumKeluar) {
      stokKonsisten = false;
    }

    const tersedia = hitungStokTersedia(
      batches.map((b) => ({
        id: b.id,
        jumlahSisa: b.jumlahSisa,
        kedaluwarsa: b.kedaluwarsaYmd,
      })),
      todayYmd,
    );
    const sStok = statusStok(tersedia, med.batasMinimum);
    if (sStok === "menipis") jumlahMenipis++;
    if (sStok === "habis") jumlahHabis++;
    if (hitungStokKedaluwarsa(
      batches.map((b) => ({
        id: b.id,
        jumlahSisa: b.jumlahSisa,
        kedaluwarsa: b.kedaluwarsaYmd,
      })),
      todayYmd,
    ) > 0 && tersedia <= 0) {
      stokKonsisten = false;
    }
  }

  tambah(
    "Matematika stok obat & batch (stok = sum sisa = MASUK - KELUAR)",
    stokKonsisten && !negatifAda && !sisaMelebihiAwal,
    `${dataset.medicines.length} obat, ${dataset.stockBatches.length} batch, ${dataset.stockMovements.length} mutasi`,
  );

  const adaKoreksi = dataset.stockMovements.some((m) => m.alasan === "KOREKSI");
  const medById = new Map(dataset.medicines.map((m) => [m.id, m]));
  const adaBedaSatuan = dataset.recordMedicines.some((rm) => {
    if (!rm.medicineId || rm.jumlahKeluar === null) return false;
    const med = medById.get(rm.medicineId);
    if (!med) return false;
    return !rm.jumlah.toLowerCase().endsWith(med.satuan.toLowerCase());
  });
  tambah(
    "Kasus stok khusus (menipis, habis, hampir exp, exp, beda satuan, koreksi)",
    jumlahMenipis >= 1 &&
      jumlahHabis >= 1 &&
      jumlahBatchHampirExp >= 2 &&
      jumlahBatchExp >= 1 &&
      adaBedaSatuan &&
      adaKoreksi,
    `menipis=${jumlahMenipis}, habis=${jumlahHabis}, hampirExp=${jumlahBatchHampirExp}, exp=${jumlahBatchExp}, bedaSatuan=${adaBedaSatuan}, koreksi=${adaKoreksi}`,
  );

  // 3. Relasi 1:1 kunjungan dengan tabel detail, tanggal valid (<= today, != Minggu, 45 hari terakhir)
  const ancSet = new Set(dataset.ancRecords.map((a) => a.recordId));
  const imunSet = new Set(dataset.immunizationRecords.map((i) => i.recordId));
  const kbSet = new Set(dataset.kbRecords.map((k) => k.recordId));
  const umumSet = new Set(dataset.generalExamRecords.map((g) => g.recordId));

  let detailSatuSatu = true;
  let tanggalKunjunganValid = true;
  for (const r of dataset.medicalRecords) {
    const matchCount =
      (ancSet.has(r.id) ? 1 : 0) +
      (imunSet.has(r.id) ? 1 : 0) +
      (kbSet.has(r.id) ? 1 : 0) +
      (umumSet.has(r.id) ? 1 : 0);
    if (matchCount !== 1) detailSatuSatu = false;
    if (
      (r.jenis === "ANC" && !ancSet.has(r.id)) ||
      (r.jenis === "IMUNISASI" && !imunSet.has(r.id)) ||
      (r.jenis === "KB" && !kbSet.has(r.id)) ||
      (r.jenis === "UMUM" && !umumSet.has(r.id))
    ) {
      detailSatuSatu = false;
    }
    const diff = selisihHariYmd(r.tanggalYmd, todayYmd);
    if (diff < 0 || diff > 45 || adalahHariMinggu(r.tanggalYmd)) {
      tanggalKunjunganValid = false;
    }
  }
  tambah(
    "Kunjungan >= 80, detail 1:1, tidak di masa depan/Minggu (45 hari)",
    dataset.medicalRecords.length >= 80 && detailSatuSatu && tanggalKunjunganValid,
    `${dataset.medicalRecords.length} kunjungan, detail1:1=${detailSatuSatu}, tanggalValid=${tanggalKunjunganValid}`,
  );

  // 4. Nilai turunan klinis ANC & KB
  const recById = new Map(dataset.medicalRecords.map((r) => [r.id, r]));
  let ancTurunanCocok = true;
  let adaKek = false;
  let adaImtKurus = false;
  let adaImtGemuk = false;
  let adaHplDekat = false;
  for (const a of dataset.ancRecords) {
    const rec = recById.get(a.recordId);
    if (!rec) {
      ancTurunanCocok = false;
      continue;
    }
    const expHpl = formatUtcToYmd(hitungHplNaegele(a.hphtYmd));
    const expUsia = hitungUsiaKehamilan(a.hphtYmd, rec.tanggalYmd).minggu;
    if (a.hplYmd !== expHpl || a.usiaKehamilanMinggu !== expUsia) {
      ancTurunanCocok = false;
    }
    if (isRisikoKek(a.lilaCm)) adaKek = true;
    const imt = hitungImt(a.beratBadanKg, a.tinggiBadanCm);
    if (imt !== null) {
      const kat = kategoriImt(imt);
      if (kat === "Kurus") adaImtKurus = true;
      if (kat === "Gemuk" || kat === "Obesitas") adaImtGemuk = true;
    }
    const hplDiff = selisihHariYmd(todayYmd, a.hplYmd);
    if (hplDiff >= 1 && hplDiff <= 21) adaHplDekat = true;
  }
  let kbTurunanCocok = true;
  for (const k of dataset.kbRecords) {
    const rec = recById.get(k.recordId);
    if (!rec) {
      kbTurunanCocok = false;
      continue;
    }
    const expKembali = hitungSaranTanggalKembali(
      k.metode,
      rec.tanggalYmd,
      k.statusAkseptor,
    );
    if (k.tanggalKembaliYmd !== expKembali) kbTurunanCocok = false;
  }
  tambah(
    "Nilai turunan klinis ANC (HPL, usia, KEK, IMT, HPL dekat) & KB",
    ancTurunanCocok && kbTurunanCocok && adaKek && adaImtKurus && adaImtGemuk && adaHplDekat,
    `ancCocok=${ancTurunanCocok}, kbCocok=${kbTurunanCocok}, KEK=${adaKek}, kurus=${adaImtKurus}, gemuk=${adaImtGemuk}, hplDekat=${adaHplDekat}`,
  );

  // 5. Aturan janji temu (lampau & mendatang)
  const patById = new Map(dataset.patients.map((p) => [p.id, p]));
  const recKeySet = new Set(
    dataset.medicalRecords.map((r) => `${r.patientId}|${r.tanggalYmd}|${r.jenis}`),
  );
  let janjiValid = true;
  let jumlahMendatang = 0;
  const countPerTanggal = new Map<string, { terk: number; menu: number }>();
  const aktifPerPasien = new Map<string, number>();
  const aktifPasienTanggal = new Set<string>();

  for (const app of dataset.appointments) {
    const pat = patById.get(app.patientId);
    if (!pat || adalahHariMinggu(app.tanggalYmd)) {
      janjiValid = false;
      continue;
    }
    const diff = selisihHariYmd(todayYmd, app.tanggalYmd);
    if (diff <= 0) {
      if (app.status === "MENUNGGU" || app.status === "DIKONFIRMASI") {
        janjiValid = false;
      }
      if (app.status === "SELESAI") {
        if (!recKeySet.has(`${app.patientId}|${app.tanggalYmd}|${app.jenis}`)) {
          janjiValid = false;
        }
      }
    } else {
      jumlahMendatang++;
      if (app.status !== "MENUNGGU" && app.status !== "DIKONFIRMASI") {
        janjiValid = false;
      }
      const cur = countPerTanggal.get(app.tanggalYmd) ?? { terk: 0, menu: 0 };
      const cekB = bisaBooking({
        tanggal: app.tanggalYmd,
        hariIni: todayYmd,
        hariBuka: "1,2,3,4,5,6",
        maksHari: 14,
        tutup: false,
        terkonfirmasi: cur.terk,
        menunggu: cur.menu,
        kuota: 10,
      });
      if (!cekB.ok) janjiValid = false;
      if (app.status === "DIKONFIRMASI") cur.terk++;
      else cur.menu++;
      countPerTanggal.set(app.tanggalYmd, cur);

      const ptKey = `${app.patientId}|${app.tanggalYmd}`;
      if (aktifPasienTanggal.has(ptKey)) janjiValid = false;
      aktifPasienTanggal.add(ptKey);

      const jmlP = (aktifPerPasien.get(app.patientId) ?? 0) + 1;
      if (jmlP > 3) janjiValid = false;
      aktifPerPasien.set(app.patientId, jmlP);

      if (app.jenis === "ANC" && !bolehAnc({ jenisKelamin: pat.jenisKelamin, tanggalLahir: pat.tanggalLahirYmd }, app.tanggalYmd)) janjiValid = false;
      if (app.jenis === "KB" && !bolehKb({ jenisKelamin: pat.jenisKelamin, tanggalLahir: pat.tanggalLahirYmd }, app.tanggalYmd)) janjiValid = false;
      if (app.jenis === "IMUNISASI" && !bolehImunisasi({ tanggalLahir: pat.tanggalLahirYmd }, app.tanggalYmd)) janjiValid = false;
    }
  }
  tambah(
    "Aturan janji temu lampau & mendatang (>= 12, kuota, kelayakan)",
    janjiValid && jumlahMendatang >= 12,
    `${dataset.appointments.length} total janji (${jumlahMendatang} mendatang), valid=${janjiValid}`,
  );

  return {
    semuaLulus: cek.every((c) => c.lulus),
    pemeriksaan: cek,
  };
}
