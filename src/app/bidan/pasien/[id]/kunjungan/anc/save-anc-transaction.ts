import { prisma } from "@/lib/prisma";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PrescribedMedicineItem } from "@/lib/validation/obat-diberikan";
import { simpanObatDiberikan } from "@/lib/queries/obat-diberikan";
import type { DraftHistoryToSave } from "./parse-draft-histories";

export interface SaveAncTransactionParams {
  patientId: string;
  parsedData: AncVisitInput;
  kunjunganDate: Date;
  hphtDate: Date;
  hplDate: Date;
  usiaKehamilanMinggu: number;
  isFirstAnc: boolean;
  draftHistoriesToSave: DraftHistoryToSave[];
  validMedicines: PrescribedMedicineItem[];
}

export async function saveAncTransaction(params: SaveAncTransactionParams) {
  const {
    patientId,
    parsedData,
    kunjunganDate,
    hphtDate,
    hplDate,
    usiaKehamilanMinggu,
    isFirstAnc,
    draftHistoriesToSave,
    validMedicines,
  } = params;

  return await prisma.$transaction(
    async (tx) => {
      const rec = await tx.medicalRecord.create({
        data: {
          patientId,
          jenis: "ANC",
          tanggal: kunjunganDate,
          keluhan: parsedData.keluhan || null,
          tindakan: parsedData.tindakan || null,
          catatan: parsedData.catatan || null,
          anc: {
            create: {
              hpht: hphtDate,
              hpl: hplDate,
              usiaKehamilanMinggu,
              sistolik: parseInt(parsedData.sistolik, 10),
              diastolik: parseInt(parsedData.diastolik, 10),
              beratBadanKg: parseFloat(parsedData.beratBadanKg.replace(",", ".")),
              tinggiBadanCm: parseFloat(parsedData.tinggiBadanCm.replace(",", ".")),
              lilaCm: parsedData.lilaCm
                ? parseFloat(parsedData.lilaCm.replace(",", "."))
                : null,
              statusTd: parsedData.statusTd || null,
              tinggiFundusCm: parsedData.tinggiFundusCm
                ? parseFloat(parsedData.tinggiFundusCm.replace(",", "."))
                : null,
              djj: parsedData.djj ? parseInt(parsedData.djj, 10) : null,
            },
          },
        },
        select: { id: true },
      });

      // Simpan riwayat kehamilan jika ANC pertama
      if (isFirstAnc && draftHistoriesToSave.length > 0) {
        for (const h of draftHistoriesToSave) {
          await tx.pregnancyHistory.create({
            data: {
              patientId,
              tahun: h.tahun,
              hasil: h.hasil,
              usiaKehamilanMinggu: h.usiaKehamilanMinggu,
              kembar: h.kembar,
              beratLahirGram: h.beratLahirGram,
              caraPersalinan: h.caraPersalinan,
              penolong: h.penolong,
              masalah: h.masalah,
            },
          });
        }
      }

      // Simpan resep obat dan kurangi stok inventaris secara FEFO lewat fungsi bersama
      const medsResult = await simpanObatDiberikan(tx, rec.id, validMedicines);

      return { record: rec, medsResult };
    },
    {
      maxWait: 15000,
      timeout: 15000,
    },
  );
}
