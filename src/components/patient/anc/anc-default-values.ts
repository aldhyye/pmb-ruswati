import type { AncVisitInput } from "@/lib/validation/anc";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import type { StatusTdCode } from "@/lib/td";

export function getAncDefaultValues(
  lastTb?: number | null,
  lastHpht?: string | null,
  statusTd?: StatusTdCode,
): AncVisitInput {
  return {
    tanggalKunjungan: getTodayJakartaYmd(),
    sistolik: "",
    diastolik: "",
    beratBadanKg: "",
    tinggiBadanCm: lastTb ? String(lastTb) : "",
    lilaCm: undefined,
    statusTd,
    tinggiFundusCm: undefined,
    djj: undefined,
    keluhan: "",
    hpht: lastHpht || "",
    tindakan: "",
    catatan: "",
    medicines: [],
  };
}

