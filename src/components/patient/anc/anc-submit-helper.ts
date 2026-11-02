import { createAncVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/anc/actions";
import { editAncVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/actions";
import type { AncVisitInput } from "@/lib/validation/anc";
import type { PregnancyHistoryRecordItem } from "@/app/bidan/pasien/[id]/riwayat-kehamilan/actions";
import {
  serialisasiDaftarObat,
  MEDICINES_FORM_KEY,
} from "@/lib/validation/obat-diberikan";

interface SubmitAncVisitParams {
  patientId: string;
  data: AncVisitInput;
  isFirstAnc: boolean;
  riwayatPilihan: "" | "PERTAMA" | "ADA_RIWAYAT";
  draftHistories: PregnancyHistoryRecordItem[];
  mode?: "create" | "edit";
  recordId?: string;
  alasanKoreksi?: string;
  terakhirDiperbarui?: string;
}

export async function submitAncVisit({
  patientId,
  data,
  isFirstAnc,
  riwayatPilihan,
  draftHistories,
  mode,
  recordId,
  alasanKoreksi,
  terakhirDiperbarui,
}: SubmitAncVisitParams) {
  const formData = new FormData();
  formData.set("tanggalKunjungan", data.tanggalKunjungan);
  formData.set("sistolik", String(data.sistolik));
  formData.set("diastolik", String(data.diastolik));
  formData.set("beratBadanKg", String(data.beratBadanKg));
  formData.set("tinggiBadanCm", String(data.tinggiBadanCm));
  if (data.lilaCm) formData.set("lilaCm", String(data.lilaCm));
  if (data.statusTd) formData.set("statusTd", String(data.statusTd));
  if (data.tinggiFundusCm !== undefined && data.tinggiFundusCm !== null) {
    formData.set("tinggiFundusCm", String(data.tinggiFundusCm));
  }
  if (data.djj !== undefined && data.djj !== null) {
    formData.set("djj", String(data.djj));
  }
  if (data.keluhan) formData.set("keluhan", data.keluhan);
  formData.set("hpht", data.hpht);
  if (data.tindakan) formData.set("tindakan", data.tindakan);
  if (data.catatan) formData.set("catatan", data.catatan);

  if (data.medicines && data.medicines.length > 0) {
    formData.set(MEDICINES_FORM_KEY, serialisasiDaftarObat(data.medicines));
  }

  if (alasanKoreksi) formData.set("alasanKoreksi", alasanKoreksi);
  if (terakhirDiperbarui) formData.set("terakhirDiperbarui", terakhirDiperbarui);

  if (mode === "edit" && recordId) {
    return await editAncVisitAction(patientId, recordId, {}, formData);
  }

  if (isFirstAnc) {
    formData.set("riwayatPilihan", riwayatPilihan);
    if (draftHistories.length > 0) {
      formData.set("draftHistories", JSON.stringify(draftHistories));
    }
  }

  return await createAncVisitAction(patientId, {}, formData);
}
