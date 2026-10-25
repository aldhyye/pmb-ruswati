import type { TimelineRecordItem } from "@/components/patient/timeline/types";

export interface RecordsMonthGroup {
  bulanTahun: string;
  records: TimelineRecordItem[];
}

/**
 * Format Date atau string tanggal ke judul bulan Indonesia, misal "Oktober 2026".
 */
export function formatBulanTahunIndo(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

/**
 * Mengelompokkan riwayat kunjungan berdasarkan bulan tahun.
 */
export function groupRecordsByMonth(
  records: TimelineRecordItem[],
): RecordsMonthGroup[] {
  const groupMap = new Map<string, TimelineRecordItem[]>();

  for (const rec of records) {
    const key = formatBulanTahunIndo(rec.tanggal);
    const existing = groupMap.get(key);
    if (existing) {
      existing.push(rec);
    } else {
      groupMap.set(key, [rec]);
    }
  }

  const groups: RecordsMonthGroup[] = [];
  groupMap.forEach((groupRecords, bulanTahun) => {
    groups.push({ bulanTahun, records: groupRecords });
  });

  return groups;
}
