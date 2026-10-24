import React from "react";
import type { ChartDayItem } from "@/lib/queries/beranda";

interface BerandaChartPanelProps {
  days: ChartDayItem[];
}

export function BerandaChartPanel({ days }: BerandaChartPanelProps) {
  const maxVal = Math.max(5, ...days.map((d) => d.count));
  const chartHeight = 120; // tinggi maksimum batang piksel di SVG
  const baselineY = 150; // posisi garis dasar sumbu X

  const summaryText = days
    .map(
      (d) =>
        `${d.labelHari} (${d.tanggalHari}): ${d.count} kunjungan${
          d.isHariIni ? " (hari ini)" : ""
        }`,
    )
    .join(", ");

  return (
    <div className="bg-card border border-line rounded-xl p-4 sm:p-5 space-y-4">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Kunjungan 7 hari terakhir
          </h2>
          <p className="text-xs text-ink-2 mt-0.5">
            Tren volume pelayanan pasien seminggu ke belakang
          </p>
        </div>
        <span className="text-xs text-ink-2 font-medium tabular-nums">
          Total 7 hari:{" "}
          <span className="font-semibold text-ink">
            {days.reduce((acc, d) => acc + d.count, 0)}
          </span>{" "}
          kunjungan
        </span>
      </div>

      {/* Aksesibilitas: Tabel Pembaca Layar */}
      <table className="sr-only">
        <caption>Kunjungan 7 hari terakhir di PMB Ruswati</caption>
        <thead>
          <tr>
            <th scope="col">Hari</th>
            <th scope="col">Tanggal</th>
            <th scope="col">Jumlah Kunjungan</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.ymd}>
              <td>{d.labelHari}</td>
              <td>{d.tanggalHari}</td>
              <td>
                {d.count} kunjungan{d.isHariIni ? " (hari ini)" : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Diagram Batang SVG Murni */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 700 200"
          className="w-full h-48 sm:h-56 min-w-[500px]"
          aria-label={`Diagram batang kunjungan 7 hari terakhir. ${summaryText}`}
          role="img"
        >
          {/* Garis Dasar Tipis */}
          <line
            x1="20"
            y1={baselineY}
            x2="680"
            y2={baselineY}
            stroke="#E4DDD0"
            strokeWidth="1"
          />

          {days.map((d, idx) => {
            const colWidth = 640 / 7;
            const cx = 30 + idx * colWidth + colWidth / 2;
            const barW = 44;
            const barH = d.count > 0 ? Math.max(8, (d.count / maxVal) * chartHeight) : 2;
            const barX = cx - barW / 2;
            const barY = baselineY - barH;

            return (
              <g key={d.ymd} className="transition-all duration-200">
                {/* Batang Kunjungan */}
                <rect
                  x={barX}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx="6"
                  ry="6"
                  fill="#0F5C55"
                  opacity={d.isHariIni ? 1 : 0.35}
                />

                {/* Angka di Atas Batang */}
                <text
                  x={cx}
                  y={barY - 8}
                  textAnchor="middle"
                  className={`text-xs font-bold tabular-nums ${
                    d.isHariIni ? "fill-teal-700" : "fill-ink"
                  }`}
                  fontSize="13"
                >
                  {d.count}
                </text>

                {/* Label Hari */}
                <text
                  x={cx}
                  y={baselineY + 20}
                  textAnchor="middle"
                  className={`text-xs ${
                    d.isHariIni ? "font-bold fill-teal-700" : "font-semibold fill-ink"
                  }`}
                  fontSize="12"
                >
                  {d.labelHari}
                </text>

                {/* Tanggal Hari */}
                <text
                  x={cx}
                  y={baselineY + 36}
                  textAnchor="middle"
                  className="fill-ink-2"
                  fontSize="10"
                >
                  {d.tanggalHari}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function BerandaChartPanelSkeleton() {
  return (
    <div className="bg-card border border-line rounded-xl p-5 space-y-4 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 bg-sunken rounded w-1/4" />
        <div className="h-3 bg-sunken rounded w-24" />
      </div>
      <div className="h-48 bg-sunken/60 rounded-lg" />
    </div>
  );
}
