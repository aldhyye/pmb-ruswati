import { createKbVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/kb/actions";
import { editKbVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/[recordId]/edit/actions";
import type { KbVisitInput } from "./types";

export async function submitKbVisit(
  patientId: string,
  data: KbVisitInput,
  options?: {
    mode?: "create" | "edit";
    recordId?: string;
    alasanKoreksi?: string;
    terakhirDiperbarui?: string;
  },
) {
  const formData = new FormData();
  formData.set("tanggalKunjungan", data.tanggalKunjungan);
  formData.set("statusAkseptor", data.statusAkseptor);
  if (data.hphtTerakhir) formData.set("hphtTerakhir", data.hphtTerakhir);
  formData.set("dipastikanTidakHamil", String(Boolean(data.dipastikanTidakHamil)));
  formData.set("metode", data.metode);
  if (data.sistolik !== undefined && data.sistolik !== null && String(data.sistolik).trim() !== "") {
    formData.set("sistolik", String(data.sistolik));
  }
  if (data.diastolik !== undefined && data.diastolik !== null && String(data.diastolik).trim() !== "") {
    formData.set("diastolik", String(data.diastolik));
  }
  if (data.beratBadanKg !== undefined && data.beratBadanKg !== null && String(data.beratBadanKg).trim() !== "") {
    formData.set("beratBadanKg", String(data.beratBadanKg));
  }
  if (data.statusAkseptor !== "CABUT" && data.tanggalKembali) {
    formData.set("tanggalKembali", data.tanggalKembali);
  }
  if (data.keluhan) formData.set("keluhan", data.keluhan);
  if (data.catatan) formData.set("catatan", data.catatan);

  if (options?.alasanKoreksi) formData.set("alasanKoreksi", options.alasanKoreksi);
  if (options?.terakhirDiperbarui) formData.set("terakhirDiperbarui", options.terakhirDiperbarui);

  if (options?.mode === "edit" && options.recordId) {
    return await editKbVisitAction(patientId, options.recordId, {}, formData);
  }

  return await createKbVisitAction(patientId, {}, formData);
}

