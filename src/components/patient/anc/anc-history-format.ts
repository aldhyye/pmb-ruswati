import { formatHasilKehamilan } from "@/lib/pregnancy-history-utils";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";

export function formatRiwayatRingkas(h: PregnancyHistoryRecordItem): string {
  const parts: string[] = [String(h.tahun)];
  parts.push(formatHasilKehamilan(h.hasil));
  if (h.caraPersalinan) {
    parts.push(h.caraPersalinan === "NORMAL" ? "Normal" : "Sesar");
  }
  if (h.beratLahirGram) {
    parts.push(`${h.beratLahirGram.toLocaleString("id-ID")} g`);
  }
  if (h.usiaKehamilanMinggu && h.hasil === "KEGUGURAN") {
    parts.push(`${h.usiaKehamilanMinggu} mg`);
  }
  if (h.kembar) {
    parts.push("Kembar");
  }
  return parts.join(" · ");
}
