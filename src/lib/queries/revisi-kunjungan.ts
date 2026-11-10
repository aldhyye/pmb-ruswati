import type { Prisma } from "@/generated/prisma/client";

export interface SnapshotSebelumRecord {
  id: string;
  patientId: string;
  jenis: string;
  tanggal: string;
  keluhan: string | null;
  tindakan: string | null;
  catatan: string | null;
  anc?: Record<string, unknown> | null;
  umum?: Record<string, unknown> | null;
  imunisasi?: Record<string, unknown> | null;
  kb?: Record<string, unknown> | null;
  obat?: Array<{
    medicineId: string | null;
    namaObat: string;
    jumlah: string | null;
    jumlahKeluar: number | null;
    aturanPakai: string | null;
  }>;
}

/**
 * Menyusun snapshot JSON isi lengkap rekam medis sebelum diedit.
 * Hanya memuat data rekam medis itu sendiri tanpa data pribadi tambahan.
 */
export function buatSnapshotKunjungan(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  record: any,
): SnapshotSebelumRecord {
  return {
    id: record.id,
    patientId: record.patientId,
    jenis: record.jenis,
    tanggal: record.tanggal instanceof Date ? record.tanggal.toISOString() : String(record.tanggal),
    keluhan: record.keluhan ?? null,
    tindakan: record.tindakan ?? null,
    catatan: record.catatan ?? null,
    anc: record.anc
      ? {
          hpht: record.anc.hpht instanceof Date ? record.anc.hpht.toISOString() : record.anc.hpht,
          hpl: record.anc.hpl instanceof Date ? record.anc.hpl.toISOString() : record.anc.hpl,
          usiaKehamilanMinggu: record.anc.usiaKehamilanMinggu,
          sistolik: record.anc.sistolik,
          diastolik: record.anc.diastolik,
          beratBadanKg: String(record.anc.beratBadanKg),
          tinggiBadanCm: record.anc.tinggiBadanCm != null ? String(record.anc.tinggiBadanCm) : null,
          lilaCm: record.anc.lilaCm != null ? String(record.anc.lilaCm) : null,
          statusTd: record.anc.statusTd ?? null,
          tinggiFundusCm: record.anc.tinggiFundusCm != null ? String(record.anc.tinggiFundusCm) : null,
          djj: record.anc.djj ?? null,
        }
      : null,
    umum: record.umum
      ? {
          sistolik: record.umum.sistolik ?? null,
          diastolik: record.umum.diastolik ?? null,
          suhuC: record.umum.suhuC != null ? String(record.umum.suhuC) : null,
          nadi: record.umum.nadi ?? null,
          napas: record.umum.napas ?? null,
          beratBadanKg: record.umum.beratBadanKg != null ? String(record.umum.beratBadanKg) : null,
          diagnosis: record.umum.diagnosis ?? null,
        }
      : null,
    imunisasi: record.imunisasi
      ? {
          jenisVaksin: record.imunisasi.jenisVaksin ?? null,
          beratBadanKg: record.imunisasi.beratBadanKg != null ? String(record.imunisasi.beratBadanKg) : null,
          tinggiBadanCm: record.imunisasi.tinggiBadanCm != null ? String(record.imunisasi.tinggiBadanCm) : null,
          lingkarKepalaCm: record.imunisasi.lingkarKepalaCm != null ? String(record.imunisasi.lingkarKepalaCm) : null,
          tanggalBerikutnya:
            record.imunisasi.tanggalBerikutnya instanceof Date
              ? record.imunisasi.tanggalBerikutnya.toISOString()
              : record.imunisasi.tanggalBerikutnya ?? null,
          doses: (record.imunisasi.doses || []).map((d: { jenisVaksin: string; dosisKe: number | null }) => ({
            jenisVaksin: d.jenisVaksin,
            dosisKe: d.dosisKe ?? null,
          })),
        }
      : null,
    kb: record.kb
      ? {
          metode: record.kb.metode,
          statusAkseptor: record.kb.statusAkseptor ?? null,
          sistolik: record.kb.sistolik ?? null,
          diastolik: record.kb.diastolik ?? null,
          beratBadanKg: record.kb.beratBadanKg != null ? String(record.kb.beratBadanKg) : null,
          tanggalKembali:
            record.kb.tanggalKembali instanceof Date
              ? record.kb.tanggalKembali.toISOString()
              : record.kb.tanggalKembali ?? null,
          hphtTerakhir:
            record.kb.hphtTerakhir instanceof Date
              ? record.kb.hphtTerakhir.toISOString()
              : record.kb.hphtTerakhir ?? null,
          dipastikanTidakHamil: Boolean(record.kb.dipastikanTidakHamil),
        }
      : null,
    obat: (record.obat || []).map(
      (o: {
        medicineId: string | null;
        namaObat: string;
        jumlah: string | null;
        jumlahKeluar: number | null;
        aturanPakai: string | null;
      }) => ({
        medicineId: o.medicineId ?? null,
        namaObat: o.namaObat,
        jumlah: o.jumlah ?? null,
        jumlahKeluar: o.jumlahKeluar ?? null,
        aturanPakai: o.aturanPakai ?? null,
      }),
    ),
  };
}

/**
 * Mencatat riwayat revisi pada tabel `medical_record_revisions`.
 */
export async function simpanRevisiKunjungan(
  tx: Prisma.TransactionClient,
  params: {
    recordId: string;
    diubahOlehId: string;
    alasan?: string | null;
    snapshotSebelum: SnapshotSebelumRecord;
  },
) {
  const alasanBersih = params.alasan?.trim() ? params.alasan.trim().slice(0, 500) : null;

  return await tx.medicalRecordRevision.create({
    data: {
      recordId: params.recordId,
      diubahOlehId: params.diubahOlehId,
      alasan: alasanBersih,
      snapshotSebelum: params.snapshotSebelum as unknown as Prisma.InputJsonValue,
    },
  });
}

/**
 * Memeriksa apakah ada perubahan nyata antara data lama (snapshot) dan data baru.
 * Jika tidak ada perubahan sama sekali, kembalikan false agar revisi & mutasi stok tidak dibuat.
 */
export function apakahAdaPerubahanKunjungan(
  snapshot: SnapshotSebelumRecord,
  dataBaru: Record<string, unknown>,
  obatBaru?: Array<{
    medicineId?: string | null;
    namaObat: string;
    jumlah?: string | null;
    jumlahKeluar?: number | null;
    aturanPakai?: string | null;
  }>,
): boolean {
  const normStr = (v: unknown) => (v != null && String(v).trim() !== "" ? String(v).trim() : null);
  const normDate = (v: unknown) => (v != null && String(v).trim() !== "" ? String(v).split("T")[0] : null);
  const normNum = (v: unknown) => (v != null && String(v).trim() !== "" ? String(v).replace(",", ".").trim() : null);

  if (normDate(snapshot.tanggal) !== normDate(dataBaru.tanggalKunjungan)) return true;
  if (normStr(snapshot.keluhan) !== normStr(dataBaru.keluhan)) return true;
  if (normStr(snapshot.tindakan) !== normStr(dataBaru.tindakan)) return true;
  if (normStr(snapshot.catatan) !== normStr(dataBaru.catatan)) return true;

  if (snapshot.anc) {
    if (normDate(snapshot.anc.hpht) !== normDate(dataBaru.hpht)) return true;
    if (normStr(snapshot.anc.sistolik) !== normStr(dataBaru.sistolik)) return true;
    if (normStr(snapshot.anc.diastolik) !== normStr(dataBaru.diastolik)) return true;
    if (normNum(snapshot.anc.beratBadanKg) !== normNum(dataBaru.beratBadanKg)) return true;
    if (normNum(snapshot.anc.tinggiBadanCm) !== normNum(dataBaru.tinggiBadanCm)) return true;
    if (normNum(snapshot.anc.lilaCm) !== normNum(dataBaru.lilaCm)) return true;
    if (normStr(snapshot.anc.statusTd) !== normStr(dataBaru.statusTd)) return true;
    if (normNum(snapshot.anc.tinggiFundusCm) !== normNum(dataBaru.tinggiFundusCm)) return true;
    if (normStr(snapshot.anc.djj) !== normStr(dataBaru.djj)) return true;
  }

  if (snapshot.umum) {
    if (normStr(snapshot.umum.sistolik) !== normStr(dataBaru.sistolik)) return true;
    if (normStr(snapshot.umum.diastolik) !== normStr(dataBaru.diastolik)) return true;
    if (normNum(snapshot.umum.suhuC) !== normNum(dataBaru.suhuC)) return true;
    if (normStr(snapshot.umum.nadi) !== normStr(dataBaru.nadi)) return true;
    if (normStr(snapshot.umum.napas) !== normStr(dataBaru.napas)) return true;
    if (normNum(snapshot.umum.beratBadanKg) !== normNum(dataBaru.beratBadanKg)) return true;
    if (normStr(snapshot.umum.diagnosis) !== normStr(dataBaru.diagnosis)) return true;
  }

  if (snapshot.kb) {
    if (normStr(snapshot.kb.metode) !== normStr(dataBaru.metode)) return true;
    if (normStr(snapshot.kb.statusAkseptor) !== normStr(dataBaru.statusAkseptor)) return true;
    if (normStr(snapshot.kb.sistolik) !== normStr(dataBaru.sistolik)) return true;
    if (normStr(snapshot.kb.diastolik) !== normStr(dataBaru.diastolik)) return true;
    if (normNum(snapshot.kb.beratBadanKg) !== normNum(dataBaru.beratBadanKg)) return true;
    if (normDate(snapshot.kb.tanggalKembali) !== normDate(dataBaru.tanggalKembali)) return true;
    if (normDate(snapshot.kb.hphtTerakhir) !== normDate(dataBaru.hphtTerakhir)) return true;
    if (Boolean(snapshot.kb.dipastikanTidakHamil) !== Boolean(dataBaru.dipastikanTidakHamil)) return true;
  }

  if (snapshot.imunisasi) {
    if (normNum(snapshot.imunisasi.beratBadanKg) !== normNum(dataBaru.beratBadanKg)) return true;
    if (normNum(snapshot.imunisasi.tinggiBadanCm) !== normNum(dataBaru.tinggiBadanCm)) return true;
    if (normNum(snapshot.imunisasi.lingkarKepalaCm) !== normNum(dataBaru.lingkarKepalaCm)) return true;
    if (normDate(snapshot.imunisasi.tanggalBerikutnya) !== normDate(dataBaru.tanggalBerikutnya)) return true;

    const oldDoses = (snapshot.imunisasi.doses as Array<{ jenisVaksin: string; dosisKe: number | null }>) || [];
    const newDoses = (dataBaru.doses as Array<{ jenisVaksin: string; dosisKe?: number | string | null }>) || [];
    if (oldDoses.length !== newDoses.length) return true;
    for (let i = 0; i < oldDoses.length; i++) {
      if (normStr(oldDoses[i].jenisVaksin) !== normStr(newDoses[i].jenisVaksin)) return true;
      if (normStr(oldDoses[i].dosisKe) !== normStr(newDoses[i].dosisKe)) return true;
    }
  }

  if (obatBaru !== undefined) {
    const validBaru = obatBaru.filter((b) => Boolean(b.namaObat?.trim()));
    const oldObat = snapshot.obat || [];
    if (oldObat.length !== validBaru.length) return true;

    for (let i = 0; i < oldObat.length; i++) {
      const o = oldObat[i];
      const b = validBaru[i];
      if (normStr(o.medicineId) !== normStr(b.medicineId)) return true;
      if (normStr(o.namaObat) !== normStr(b.namaObat)) return true;
      if (normStr(o.aturanPakai) !== normStr(b.aturanPakai)) return true;
      const oKeluar = o.jumlahKeluar ?? null;
      let bKeluar = b.jumlahKeluar ?? null;
      if (bKeluar === null && b.jumlah) {
        const parsed = parseInt(b.jumlah.split(/\s+/)[0], 10);
        if (!isNaN(parsed)) bKeluar = parsed;
      }
      if (oKeluar !== bKeluar) return true;
      const oAmt = o.jumlah ? o.jumlah.split(/\s+/)[0] : null;
      const bAmt = b.jumlah ? b.jumlah.split(/\s+/)[0] : null;
      if (normStr(oAmt) !== normStr(bAmt)) return true;
    }
  }

  return false;
}
