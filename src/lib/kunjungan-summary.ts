import type { JenisKunjungan } from "@/generated/prisma/client";

export interface RingkasanKunjunganInput {
  jenis: JenisKunjungan | string;
  keluhan?: string | null;
  tindakan?: string | null;
  anc?: { usiaKehamilanMinggu: number; sistolik: number; diastolik: number } | null;
  imunisasi?: { doses: { jenisVaksin: string; dosisKe?: number | null }[] } | null;
  kb?: { metode: string; statusAkseptor?: string | null } | null;
  umum?: { diagnosis?: string | null } | null;
  obat?: { id?: string; namaObat: string }[] | null;
}

/**
 * Buat ringkasan ringkas dari data medis kunjungan untuk tabel register, beranda, dan timeline.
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
      if (record.obat && record.obat.length > 0) {
        parts.push(`${record.obat.length} obat`);
      }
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
      const base =
        record.umum?.diagnosis ||
        record.keluhan ||
        record.tindakan ||
        "Pemeriksaan umum";
      if (record.obat && record.obat.length > 0) {
        return `${base} • ${record.obat.length} obat`;
      }
      return base;
    }
    default:
      return record.keluhan || record.tindakan || "-";
  }
}
