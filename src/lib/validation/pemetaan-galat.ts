/**
 * Pemetaan galat bersarang (klien dan server) untuk wizard ANC dan form Umum.
 * Menelusuri FieldErrors dari React Hook Form dan fieldErrors dari server,
 * memetakan kunci bersarang (mis. "medicines.0.jumlah", "obat.0.jumlahKeluar"),
 * dan menentukan langkah pertama yang memiliki isian bergalat yang terlihat.
 */

export interface ItemPesanRingkasan {
  id?: string;
  teks: string;
  langkah?: number;
}

export interface HasilPemetaanGalat {
  daftarPesanRingkasan: ItemPesanRingkasan[];
  galatPerBarisObat: Record<number, string[]>;
  langkahPertama: number | null;
}

const LABEL_FIELD_MAP: Record<string, { label: string; langkah?: number; id?: string }> = {
  tanggalKunjungan: { label: "Tanggal kunjungan", langkah: 1, id: "tanggalKunjungan" },
  hpht: { label: "HPHT", langkah: 1, id: "hpht" },
  sistolik: { label: "Tekanan darah sistolik", langkah: 1, id: "sistolik" },
  diastolik: { label: "Tekanan darah diastolik", langkah: 1, id: "diastolik" },
  beratBadanKg: { label: "Berat badan", langkah: 1, id: "beratBadanKg" },
  tinggiBadanCm: { label: "Tinggi badan", langkah: 1, id: "tinggiBadanCm" },
  lilaCm: { label: "Lingkar lengan atas (LiLA)", langkah: 1, id: "lilaCm" },
  keluhan: { label: "Keluhan", langkah: 1, id: "keluhan" },
  tinggiFundusCm: { label: "Tinggi fundus uteri (TFU)", langkah: 2, id: "tinggiFundusCm" },
  djj: { label: "Denyut jantung janin (DJJ)", langkah: 2, id: "djj" },
  statusTd: { label: "Status imunisasi Td", langkah: 2, id: "statusTd" },
  riwayatPilihan: { label: "Riwayat kehamilan", langkah: 2, id: "riwayatPilihan" },
  draftHistories: { label: "Riwayat kehamilan", langkah: 2, id: "draftHistories" },
  suhuC: { label: "Suhu tubuh", id: "suhuC" },
  nadi: { label: "Frekuensi nadi", id: "nadi" },
  napas: { label: "Frekuensi napas", id: "napas" },
  diagnosis: { label: "Diagnosis", id: "diagnosis" },
  tindakan: { label: "Tindakan", langkah: 4, id: "tindakan" },
  catatan: { label: "Catatan", langkah: 4, id: "catatan" },
  medicines: { label: "Obat yang diberikan", langkah: 3, id: "pemilih-obat-desktop" },
  obat: { label: "Obat yang diberikan", langkah: 3, id: "pemilih-obat-desktop" },
};

/**
 * Uraikan string path seperti "medicines.0.jumlah", "obat[0].jumlahKeluar", atau "0.jumlah"
 */
function parseMedicinePath(
  path: string,
): { barisIndex: number; field?: string } | null {
  const matchWithPrefix = path.match(
    /(?:medicines|obat)[\.\[](\d+)[\.\]]?\.?([a-zA-Z0-9_]+)?/,
  );
  if (matchWithPrefix) {
    return {
      barisIndex: parseInt(matchWithPrefix[1], 10),
      field: matchWithPrefix[2],
    };
  }

  const matchDirectIndex = path.match(/^(\d+)(?:\.([a-zA-Z0-9_]+))?$/);
  if (matchDirectIndex) {
    return {
      barisIndex: parseInt(matchDirectIndex[1], 10),
      field: matchDirectIndex[2],
    };
  }

  return null;
}

/**
 * Ekstraksi pasangan [path, message] dari objek bersarang (RHF FieldErrors atau Server fieldErrors).
 */
export function ekstrakPasanganGalat(
  rawErrors: unknown,
  prefix = "",
): Array<{ path: string; message: string }> {
  if (!rawErrors || typeof rawErrors !== "object") return [];
  const hasil: Array<{ path: string; message: string }> = [];

  const walk = (obj: unknown, curPath: string) => {
    if (!obj || typeof obj !== "object") return;
    const record = obj as Record<string, unknown>;

    // Bila ada properti message bertipe string (daun galat)
    if (typeof record.message === "string" && record.message.trim() !== "") {
      hasil.push({ path: curPath, message: record.message.trim() });
    }

    // Bila berupa array string (seperti fieldErrors dari Zod flatten)
    if (Array.isArray(obj)) {
      obj.forEach((item, idx) => {
        if (typeof item === "string" && item.trim() !== "") {
          hasil.push({ path: curPath, message: item.trim() });
        } else if (item && typeof item === "object") {
          walk(item, curPath ? `${curPath}.${idx}` : String(idx));
        }
      });
      return;
    }

    for (const key of Object.keys(record)) {
      if (key === "ref" || key === "message" || key === "type") continue;
      const nextPath = curPath ? `${curPath}.${key}` : key;
      walk(record[key], nextPath);
    }
  };

  walk(rawErrors, prefix);
  return hasil;
}

/**
 * Petakan semua galat (klien RHF dan server) menjadi daftar ringkasan,
 * galat per baris obat, dan langkah wizard pertama yang memiliki galat terlihat.
 */
export function petakanGalatWizard({
  clientErrors = {},
  serverErrors = [],
  serverFieldErrors = {},
}: {
  clientErrors?: Record<string, unknown>;
  serverErrors?: string[];
  serverFieldErrors?: Record<string, unknown>;
}): HasilPemetaanGalat {
  const pasanganClient = ekstrakPasanganGalat(clientErrors);
  const pasanganServer = ekstrakPasanganGalat(serverFieldErrors);
  const semuaPasangan = [...pasanganClient, ...pasanganServer];

  const galatPerBarisObat: Record<number, string[]> = {};
  const ringkasanMap = new Map<string, ItemPesanRingkasan>();
  const langkahTerdampak = new Set<number>();

  // 1. Proses pesan error umum dari server (tanpa path field)
  serverErrors.forEach((errMsg) => {
    if (errMsg && errMsg.trim()) {
      ringkasanMap.set(errMsg, { teks: errMsg });
    }
  });

  // 2. Proses error per field
  semuaPasangan.forEach(({ path, message }) => {
    const medParsed = parseMedicinePath(path);
    if (medParsed) {
      const { barisIndex, field } = medParsed;
      if (!galatPerBarisObat[barisIndex]) {
        galatPerBarisObat[barisIndex] = [];
      }
      if (!galatPerBarisObat[barisIndex].includes(message)) {
        galatPerBarisObat[barisIndex].push(message);
      }

      const barisLabel = `Obat (baris ${barisIndex + 1})`;
      let teksRingkasan: string;
      if (message.includes(`(baris ${barisIndex + 1})`)) {
        teksRingkasan = message;
      } else if (field) {
        teksRingkasan = `${barisLabel}: ${message}`;
      } else {
        teksRingkasan = `Terdapat kesalahan pada obat (baris ${barisIndex + 1})${message ? `: ${message}` : ""}`;
      }
      ringkasanMap.set(`${path}:${message}`, {
        id: `baris-obat-${barisIndex}`,
        teks: teksRingkasan,
        langkah: 3,
      });
      langkahTerdampak.add(3);
      return;
    }

    const fieldMeta = LABEL_FIELD_MAP[path];
    if (fieldMeta) {
      const teks = `${fieldMeta.label}: ${message}`;
      ringkasanMap.set(`${path}:${message}`, {
        id: fieldMeta.id,
        teks,
        langkah: fieldMeta.langkah,
      });
      if (fieldMeta.langkah) {
        langkahTerdampak.add(fieldMeta.langkah);
      }
    } else {
      // Kunci yang tidak terpetakan ke isian
      const teks = `Terdapat kesalahan pada: ${path} (${message})`;
      ringkasanMap.set(`${path}:${message}`, {
        teks,
      });
    }
  });

  // 3. Tentukan langkah pertama yang TERLIHAT yang memuat galat (1 -> 2 -> 3 -> 4)
  let langkahPertama: number | null = null;
  for (const s of [1, 2, 3, 4]) {
    if (langkahTerdampak.has(s)) {
      langkahPertama = s;
      break;
    }
  }

  return {
    daftarPesanRingkasan: Array.from(ringkasanMap.values()),
    galatPerBarisObat,
    langkahPertama,
  };
}
