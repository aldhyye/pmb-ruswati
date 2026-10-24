import { formatTanggal } from "@/lib/format";
import { hitungUsia, formatUsia } from "@/lib/usia";

export interface GrowthRecordItem {
  id: string;
  tanggal: Date | string;
  beratBadanKg?: number | null;
  tinggiBadanCm?: number | null;
  lingkarKepalaCm?: number | null;
  tanggalBerikutnya?: Date | string | null;
  doses: Array<{
    jenisVaksin: string;
    dosisKe?: number | null;
  }>;
}

interface PatientGrowthTabProps {
  patientBirthDate: Date | string;
  growthRecords: GrowthRecordItem[];
}

function formatDecimalId(val?: number | null): string {
  if (val === undefined || val === null) return "-";
  return String(val).replace(".", ",");
}

export function PatientGrowthTab({
  patientBirthDate,
  growthRecords,
}: PatientGrowthTabProps) {
  if (growthRecords.length === 0) {
    return (
      <div className="bg-card border border-line rounded-xl p-8 text-center">
        <p className="text-sm text-ink-2">Belum ada catatan tumbuh kembang.</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-line">
        <h3 className="text-base font-semibold text-ink">
          Riwayat Tumbuh Kembang & Imunisasi
        </h3>
        <p className="text-xs text-ink-2 mt-0.5">
          Pemantauan berat badan, panjang/tinggi badan, lingkar kepala, dan vaksinasi anak.
        </p>
      </div>

      {/* Tampilan Desktop: Tabel */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-sunken border-b border-line text-ink-2 font-medium">
              <th className="py-3 px-4">Tanggal</th>
              <th className="py-3 px-4">Usia</th>
              <th className="py-3 px-4 tabular-nums">Berat (BB)</th>
              <th className="py-3 px-4 tabular-nums">Panjang/Tinggi</th>
              <th className="py-3 px-4 tabular-nums">Lingkar Kepala</th>
              <th className="py-3 px-4">Vaksin Diberikan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-ink">
            {growthRecords.map((item) => {
              const usia = hitungUsia(patientBirthDate, item.tanggal);
              const vaksinText =
                item.doses.length > 0
                  ? item.doses
                      .map((d) => (d.dosisKe ? `${d.jenisVaksin} (Dosis ${d.dosisKe})` : d.jenisVaksin))
                      .join(", ")
                  : "-";

              return (
                <tr key={item.id} className="hover:bg-sunken/40 transition-colors">
                  <td className="py-3 px-4 font-medium whitespace-nowrap">
                    {formatTanggal(item.tanggal)}
                  </td>
                  <td className="py-3 px-4 text-ink-2 whitespace-nowrap">
                    {formatUsia(usia)}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {item.beratBadanKg ? `${formatDecimalId(item.beratBadanKg)} kg` : "-"}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {item.tinggiBadanCm ? `${formatDecimalId(item.tinggiBadanCm)} cm` : "-"}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {item.lingkarKepalaCm ? `${formatDecimalId(item.lingkarKepalaCm)} cm` : "-"}
                  </td>
                  <td className="py-3 px-4 text-ink leading-relaxed">
                    {vaksinText}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tampilan Mobile: Baris Ringkas */}
      <div className="sm:hidden divide-y divide-line">
        {growthRecords.map((item) => {
          const usia = hitungUsia(patientBirthDate, item.tanggal);
          const vaksinText =
            item.doses.length > 0
              ? item.doses
                  .map((d) => (d.dosisKe ? `${d.jenisVaksin} (${d.dosisKe})` : d.jenisVaksin))
                  .join(", ")
              : "-";

          return (
            <div key={item.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">
                  {formatTanggal(item.tanggal)}
                </span>
                <span className="text-teal-800 font-medium bg-teal-50 px-2 py-0.5 rounded">
                  {formatUsia(usia)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs py-1.5 px-2.5 bg-sunken/60 rounded-lg">
                <div>
                  <span className="block text-[10px] text-ink-2">BB</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {item.beratBadanKg ? `${formatDecimalId(item.beratBadanKg)} kg` : "-"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-2">PB / TB</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {item.tinggiBadanCm ? `${formatDecimalId(item.tinggiBadanCm)} cm` : "-"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-2">LK</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {item.lingkarKepalaCm ? `${formatDecimalId(item.lingkarKepalaCm)} cm` : "-"}
                  </span>
                </div>
              </div>

              <div className="text-xs">
                <span className="text-ink-2">Vaksin: </span>
                <span className="font-medium text-ink">{vaksinText}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
