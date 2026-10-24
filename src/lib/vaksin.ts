/**
 * Daftar vaksin imunisasi dasar & lanjutan PMB Ruswati.
 * isi klinis: dikonfirmasi bidan
 */

export interface VaksinOption {
  value: string;
  label: string;
  keterangan?: string;
}

export const DAFTAR_VAKSIN: readonly VaksinOption[] = [
  { value: "Hepatitis B (HB-0)", label: "Hepatitis B (HB-0)", keterangan: "Bayi baru lahir 0-24 jam" },
  { value: "BCG", label: "BCG", keterangan: "Cegah tuberkulosis berat" },
  { value: "Polio tetes (OPV)", label: "Polio tetes (OPV)", keterangan: "Vaksin polio oral" },
  { value: "Polio suntik (IPV)", label: "Polio suntik (IPV)", keterangan: "Vaksin polio suntik" },
  { value: "DPT-HB-Hib", label: "DPT-HB-Hib", keterangan: "Difteri, pertusis, tetanus, hep B, hib" },
  { value: "Rotavirus", label: "Rotavirus", keterangan: "Cegah diare rotavirus" },
  { value: "PCV", label: "PCV", keterangan: "Pneumokokus konyugasi" },
  { value: "Campak-Rubella (MR)", label: "Campak-Rubella (MR)", keterangan: "Campak & rubella" },
  { value: "Lainnya", label: "Lainnya", keterangan: "Vaksin lain dengan isian manual" },
] as const;

export const DOSIS_OPTIONS = [1, 2, 3, 4] as const;
