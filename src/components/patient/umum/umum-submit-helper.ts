import { createGeneralVisitAction } from "@/app/bidan/pasien/[id]/kunjungan/umum/actions";
import type { GeneralVisitInput } from "./types";
import {
  serialisasiDaftarObat,
  MEDICINES_FORM_KEY,
} from "@/lib/validation/obat-diberikan";

export async function submitGeneralVisit(
  patientId: string,
  data: GeneralVisitInput,
) {
  const formData = new FormData();
  formData.set("tanggalKunjungan", data.tanggalKunjungan);
  formData.set("keluhan", data.keluhan);

  if (
    data.sistolik !== undefined &&
    data.sistolik !== null &&
    String(data.sistolik).trim() !== ""
  ) {
    formData.set("sistolik", String(data.sistolik));
  }
  if (
    data.diastolik !== undefined &&
    data.diastolik !== null &&
    String(data.diastolik).trim() !== ""
  ) {
    formData.set("diastolik", String(data.diastolik));
  }
  if (
    data.suhuC !== undefined &&
    data.suhuC !== null &&
    String(data.suhuC).trim() !== ""
  ) {
    formData.set("suhuC", String(data.suhuC));
  }
  if (
    data.nadi !== undefined &&
    data.nadi !== null &&
    String(data.nadi).trim() !== ""
  ) {
    formData.set("nadi", String(data.nadi));
  }
  if (
    data.napas !== undefined &&
    data.napas !== null &&
    String(data.napas).trim() !== ""
  ) {
    formData.set("napas", String(data.napas));
  }
  if (
    data.beratBadanKg !== undefined &&
    data.beratBadanKg !== null &&
    String(data.beratBadanKg).trim() !== ""
  ) {
    formData.set("beratBadanKg", String(data.beratBadanKg));
  }
  if (data.diagnosis) formData.set("diagnosis", data.diagnosis);
  if (data.tindakan) formData.set("tindakan", data.tindakan);
  if (data.medicines && data.medicines.length > 0) {
    formData.set(MEDICINES_FORM_KEY, serialisasiDaftarObat(data.medicines));
  }

  return await createGeneralVisitAction(patientId, {}, formData);
}

