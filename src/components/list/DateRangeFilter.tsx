"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { presetPeriode, type PresetPeriode, bulanKe } from "@/lib/periode";
import { getTodayJakartaYmd } from "@/lib/pregnancy";
import { Calendar } from "lucide-react";

interface DateRangeFilterProps {
  currentDari?: string;
  currentSampai?: string;
  defaultPreset?: PresetPeriode;
  className?: string;
}

const PRESETS: { id: PresetPeriode; label: string }[] = [
  { id: "hari-ini", label: "Hari ini" },
  { id: "7-hari", label: "7 hari" },
  { id: "30-hari", label: "30 hari" },
  { id: "bulan-ini", label: "Bulan ini" },
  { id: "bulan-lalu", label: "Bulan lalu" },
  { id: "tahun-ini", label: "Tahun ini" },
];

export function DateRangeFilter({
  currentDari = "",
  currentSampai = "",
  defaultPreset,
  className = "",
}: DateRangeFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const today = getTodayJakartaYmd();

  // Ambil dari searchParams jika prop tidak diisi
  const dariVal = currentDari || searchParams.get("dari") || "";
  const sampaiVal = currentSampai || searchParams.get("sampai") || "";

  // Deteksi preset aktif
  const detectedPreset = PRESETS.find((p) => {
    const range = presetPeriode(p.id, today);
    return range.dari === dariVal && range.sampai === sampaiVal;
  })?.id;

  const activePreset = detectedPreset || (!dariVal && !sampaiVal ? defaultPreset : undefined);
  const isCustom = !activePreset && (Boolean(dariVal) || Boolean(sampaiVal));

  const applyRange = (dari?: string, sampai?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("hal"); // Mengubah filter mengembalikan halaman ke 1

    if (dari) params.set("dari", dari);
    else params.delete("dari");

    if (sampai) params.set("sampai", sampai);
    else params.delete("sampai");

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const handlePresetClick = (p: PresetPeriode) => {
    const range = presetPeriode(p, today);
    applyRange(range.dari, range.sampai);
  };

  const handleMonthJump = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) return;
    const [y, m] = val.split("-").map(Number);
    const range = bulanKe(y, m);
    applyRange(range.dari, range.sampai);
  };

  // Bulan untuk MonthJump (12 bulan terakhir)
  const monthOptions = [];
  const [ty, tm] = today.split("-").map(Number);
  for (let i = 0; i < 12; i++) {
    const m = tm - i;
    const year = m <= 0 ? ty - 1 : ty;
    const month = m <= 0 ? m + 12 : m;
    const val = `${year}-${String(month).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
    monthOptions.push({ val, label });
  }

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Baris Chip Pintasan & Month Jump */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-ink-2 flex items-center gap-1 mr-1">
          <Calendar size={13} aria-hidden />
          <span>Periode:</span>
        </span>

        {PRESETS.map((p) => {
          const isActive = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetClick(p.id)}
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                isActive
                  ? "bg-teal-700 text-white border-teal-700 font-semibold"
                  : "bg-white text-ink border-line hover:bg-sunken"
              }`}
            >
              {p.label}
            </button>
          );
        })}

        {/* Month Jump Dropdown */}
        <div className="relative inline-flex items-center">
          <select
            aria-label="Lompat ke bulan"
            onChange={handleMonthJump}
            defaultValue=""
            className="px-2.5 py-1 text-xs rounded-full bg-white text-ink border border-line hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 cursor-pointer"
          >
            <option value="" disabled>
              Lompat ke bulan...
            </option>
            {monthOptions.map((opt) => (
              <option key={opt.val} value={opt.val}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Input Kustom Tanggal (Muncul bila Kustom atau user memilih kustom) */}
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <div className="flex items-center gap-1.5">
          <label htmlFor="filter-dari" className="text-ink-2 font-medium">
            Dari:
          </label>
          <input
            id="filter-dari"
            type="date"
            value={currentDari}
            onChange={(e) => applyRange(e.target.value, currentSampai)}
            className="px-2.5 py-1.5 text-xs text-ink bg-white border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="filter-sampai" className="text-ink-2 font-medium">
            Sampai:
          </label>
          <input
            id="filter-sampai"
            type="date"
            value={currentSampai}
            onChange={(e) => applyRange(currentDari, e.target.value)}
            className="px-2.5 py-1.5 text-xs text-ink bg-white border border-line rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          />
        </div>

        {isCustom && (
          <span className="text-[11px] font-medium text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
            Rentang Kustom Aktif
          </span>
        )}
      </div>
    </div>
  );
}
