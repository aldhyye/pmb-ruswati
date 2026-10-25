import type { TimelineRecordItem } from "@/components/patient/timeline/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializePatientRecords(records: any[]): TimelineRecordItem[] {
  return records.map((rec) => ({
    id: rec.id,
    jenis: rec.jenis,
    tanggal: rec.tanggal,
    keluhan: rec.keluhan,
    tindakan: rec.tindakan,
    catatan: rec.catatan,
    anc: rec.anc
      ? {
          hpht: rec.anc.hpht,
          hpl: rec.anc.hpl,
          usiaKehamilanMinggu: rec.anc.usiaKehamilanMinggu,
          sistolik: rec.anc.sistolik,
          diastolik: rec.anc.diastolik,
          beratBadanKg: Number(rec.anc.beratBadanKg),
          tinggiBadanCm:
            rec.anc.tinggiBadanCm !== null && rec.anc.tinggiBadanCm !== undefined
              ? Number(rec.anc.tinggiBadanCm)
              : null,
          lilaCm:
            rec.anc.lilaCm !== null && rec.anc.lilaCm !== undefined
              ? Number(rec.anc.lilaCm)
              : null,
          statusTd: rec.anc.statusTd,
          tinggiFundusCm:
            rec.anc.tinggiFundusCm !== null ? Number(rec.anc.tinggiFundusCm) : null,
          djj: rec.anc.djj,
        }
      : null,
    imunisasi: rec.imunisasi
      ? {
          beratBadanKg: rec.imunisasi.beratBadanKg ? Number(rec.imunisasi.beratBadanKg) : null,
          tinggiBadanCm: rec.imunisasi.tinggiBadanCm ? Number(rec.imunisasi.tinggiBadanCm) : null,
          lingkarKepalaCm: rec.imunisasi.lingkarKepalaCm ? Number(rec.imunisasi.lingkarKepalaCm) : null,
          tanggalBerikutnya: rec.imunisasi.tanggalBerikutnya,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          doses: rec.imunisasi.doses.map((d: any) => ({
            id: d.id,
            jenisVaksin: d.jenisVaksin,
            dosisKe: d.dosisKe,
          })),
        }
      : null,
    kb: rec.kb
      ? {
          metode: rec.kb.metode,
          statusAkseptor: rec.kb.statusAkseptor,
          sistolik: rec.kb.sistolik,
          diastolik: rec.kb.diastolik,
          beratBadanKg: rec.kb.beratBadanKg ? Number(rec.kb.beratBadanKg) : null,
          tanggalKembali: rec.kb.tanggalKembali,
        }
      : null,
    umum: rec.umum
      ? {
          sistolik: rec.umum.sistolik,
          diastolik: rec.umum.diastolik,
          suhuC: rec.umum.suhuC ? Number(rec.umum.suhuC) : null,
          nadi: rec.umum.nadi,
          napas: rec.umum.napas,
          beratBadanKg: rec.umum.beratBadanKg ? Number(rec.umum.beratBadanKg) : null,
          diagnosis: rec.umum.diagnosis,
        }
      : null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    obat: (rec.obat || []).map((o: any) => ({
      id: o.id,
      medicineId: o.medicineId,
      namaObat: o.namaObat,
      jumlah: o.jumlah,
      aturanPakai: o.aturanPakai,
      jumlahKeluar: o.jumlahKeluar,
      satuanStok: o.medicine?.satuan,
    })),
  }));
}
