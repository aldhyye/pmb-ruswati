import type { JenisKunjungan } from "@/generated/prisma/client";

export interface RingkasanKunjunganInput {
  jenis: JenisKunjungan | string;
  keluhan?: string | null;
  tindakan?: string | null;
  anc?: { usiaKehamilanMinggu: number; sistolik: number; diastolik: number } | null;
  imunisasi?: { doses: { jenisVaksin: string; dosisKe?: number | null }[] } | null;
  kb?: { metode: string; statusAkseptor?: string | null } | null;
  umum?: { diagnosis?: string | null } | null;
}

/**
 * Buat ringkasan ringkas dari data medis kunjungan untuk tabel register dan beranda.
 */
export function buatRingkasanKunjungan(record: RingkasanKunjunganInput): string {
  switch (record.jenis) {
    case "ANC": {
      const parts: string[] = [];
      if (record.anc) {
        parts.push(`UK ${record.anc.usiaKehamilanMinggu} mgg`);
        parts.push(`TD ${record.anc.sistolik}/${record.anc.diastolik}`);
      }
      if (record.keluhan) parts.push(record.keluhan);
      return parts.join(" • ") || "Pemeriksaan kehamilan";
    }
    case "IMUNISASI": {
      if (record.imunisasi && record.imunisasi.doses.length > 0) {
        return record.imunisasi.doses
          .map((d) => (d.dosisKe ? `${d.jenisVaksin} #${d.dosisKe}` : d.jenisVaksin))
          .join(", ");
      }
      return record.keluhan || "Pelayanan imunisasi";
    }
    case "KB": {
      const parts: string[] = [];
      if (record.kb?.metode) parts.push(`KB ${record.kb.metode}`);
      if (record.kb?.statusAkseptor) parts.push(record.kb.statusAkseptor);
      return parts.join(" • ") || "Pelayanan KB";
    }
    case "UMUM": {
      if (record.umum?.diagnosis) return record.umum.diagnosis;
      if (record.keluhan) return record.keluhan;
      if (record.tindakan) return record.tindakan;
      return "Pemeriksaan umum";
    }
    default:
      return record.keluhan || record.tindakan || "-";
  }
}
