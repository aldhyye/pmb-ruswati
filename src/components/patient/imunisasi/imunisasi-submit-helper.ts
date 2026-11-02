import { createImmunizationVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/imunisasi/actions";
import { editImmunizationVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/actions";
import type { ImmunizationVisitInput } from "./types";

export async function submitImunisasiVisit(
  patientId: string,
  data: ImmunizationVisitInput,
  options?: {
    mode?: "create" | "edit";
    recordId?: string;
    alasanKoreksi?: string;
    terakhirDiperbarui?: string;
  },
) {
  const formData = new FormData();
  formData.set("tanggalKunjungan", data.tanggalKunjungan);
  formData.set("dosesJson", JSON.stringify(data.doses || []));
  if (
    data.beratBadanKg !== undefined &&
    data.beratBadanKg !== null &&
    String(data.beratBadanKg).trim() !== ""
  ) {
    formData.set("beratBadanKg", String(data.beratBadanKg));
  }
  if (
    data.tinggiBadanCm !== undefined &&
    data.tinggiBadanCm !== null &&
    String(data.tinggiBadanCm).trim() !== ""
  ) {
    formData.set("tinggiBadanCm", String(data.tinggiBadanCm));
  }
  if (
    data.lingkarKepalaCm !== undefined &&
    data.lingkarKepalaCm !== null &&
    String(data.lingkarKepalaCm).trim() !== ""
  ) {
    formData.set("lingkarKepalaCm", String(data.lingkarKepalaCm));
  }
  if (data.tanggalBerikutnya) {
    formData.set("tanggalBerikutnya", data.tanggalBerikutnya);
  }
  if (data.keluhan) formData.set("keluhan", data.keluhan);
  if (data.catatan) formData.set("catatan", data.catatan);

  if (options?.alasanKoreksi) formData.set("alasanKoreksi", options.alasanKoreksi);
  if (options?.terakhirDiperbarui) formData.set("terakhirDiperbarui", options.terakhirDiperbarui);

  if (options?.mode === "edit" && options.recordId) {
    return await editImmunizationVisitAction(patientId, options.recordId, {}, formData);
  }

  return await createImmunizationVisitAction(patientId, {}, formData);
}

