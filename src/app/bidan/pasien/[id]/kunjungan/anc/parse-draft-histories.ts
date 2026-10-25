import { pregnancyHistorySchema } from "@/lib/validation/riwayat-kehamilan";
import type {
  HasilKehamilan,
  CaraPersalinan,
  PenolongPersalinan,
} from "@/lib/pregnancy-history-utils";

export interface DraftHistoryToSave {
  tahun: number;
  hasil: HasilKehamilan;
  usiaKehamilanMinggu: number | null;
  kembar: boolean;
  beratLahirGram: number | null;
  caraPersalinan: CaraPersalinan | null;
  penolong: PenolongPersalinan | null;
  masalah: string | null;
}

export function parseDraftPregnancyHistories(
  draftHistoriesRaw: string,
  patientTahunLahir: number,
): { error?: string; histories?: DraftHistoryToSave[] } {
  try {
    const parsedDrafts = JSON.parse(draftHistoriesRaw);
    if (!Array.isArray(parsedDrafts) || parsedDrafts.length === 0) {
      return { histories: [] };
    }

    const histories: DraftHistoryToSave[] = [];

    for (let i = 0; i < parsedDrafts.length; i++) {
      const item = parsedDrafts[i];
      const parsedItem = pregnancyHistorySchema.safeParse({
        tahun: String(item.tahun ?? ""),
        hasil: item.hasil,
        usiaKehamilanMinggu:
          item.usiaKehamilanMinggu !== null &&
          item.usiaKehamilanMinggu !== undefined
            ? String(item.usiaKehamilanMinggu)
            : undefined,
        kembar: item.kembar,
        beratLahirGram:
          item.beratLahirGram !== null && item.beratLahirGram !== undefined
            ? String(item.beratLahirGram)
            : undefined,
        caraPersalinan: item.caraPersalinan || undefined,
        penolong: item.penolong || undefined,
        masalah: item.masalah || undefined,
        tahunLahirPasien: patientTahunLahir,
      });

      if (!parsedItem.success) {
        const flat = parsedItem.error.flatten();
        const itemErrors = [
          ...flat.formErrors,
          ...Object.values(flat.fieldErrors).flat(),
        ];
        return {
          error: `Data riwayat kehamilan ke-${i + 1} tidak valid: ${itemErrors.join(", ")}`,
        };
      }

      histories.push({
        tahun: parseInt(parsedItem.data.tahun, 10),
        hasil: parsedItem.data.hasil as HasilKehamilan,
        usiaKehamilanMinggu:
          parsedItem.data.usiaKehamilanMinggu != null
            ? Number(parsedItem.data.usiaKehamilanMinggu)
            : null,
        kembar: Boolean(parsedItem.data.kembar),
        beratLahirGram:
          parsedItem.data.beratLahirGram != null
            ? Number(parsedItem.data.beratLahirGram)
            : null,
        caraPersalinan: (parsedItem.data.caraPersalinan as CaraPersalinan) || null,
        penolong: (parsedItem.data.penolong as PenolongPersalinan) || null,
        masalah: parsedItem.data.masalah || null,
      });
    }

    return { histories };
  } catch {
    return {
      error: "Format data riwayat kehamilan tidak valid.",
    };
  }
}
