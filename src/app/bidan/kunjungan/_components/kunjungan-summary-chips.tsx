"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import type { RegisterKunjunganSummary } from "@/lib/queries/kunjungan";
import { HeartPulse, Syringe, ShieldCheck, Stethoscope, Layers } from "lucide-react";

interface KunjunganSummaryChipsProps {
  summary: RegisterKunjunganSummary;
  jenisAktif: string;
}

export function KunjunganSummaryChips({
  summary,
  jenisAktif,
}: KunjunganSummaryChipsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSelectJenis = (jenis: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (jenis === "SEMUA") {
      params.delete("jenis");
    } else {
      params.set("jenis", jenis);
    }
    params.set("hal", "1");
    router.push(`${pathname}?${params.toString()}`);
  };

  const chips = [
    {
      key: "SEMUA",
      label: "Total",
      count: summary.total,
      icon: Layers,
    },
    {
      key: "ANC",
      label: "ANC",
      count: summary.anc,
      icon: HeartPulse,
    },
    {
      key: "IMUNISASI",
      label: "Imunisasi",
      count: summary.imunisasi,
      icon: Syringe,
    },
    {
      key: "KB",
      label: "KB",
      count: summary.kb,
      icon: ShieldCheck,
    },
    {
      key: "UMUM",
      label: "Umum",
      count: summary.umum,
      icon: Stethoscope,
    },
  ];

  return (
    <div
      role="group"
      aria-label="Penyaringan jenis kunjungan"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {chips.map((chip) => {
        const Icon = chip.icon;
        const isActive =
          jenisAktif === chip.key ||
          (chip.key === "SEMUA" && (!jenisAktif || jenisAktif === "SEMUA"));

        return (
          <button
            key={chip.key}
            type="button"
            onClick={() => handleSelectJenis(chip.key)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-full text-xs font-medium border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
              isActive
                ? "bg-teal-700 text-white border-teal-700"
                : "bg-card text-ink hover:bg-sunken border-line"
            }`}
          >
            <Icon size={14} aria-hidden />
            <span>{chip.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums leading-none ${
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-sunken text-ink-2"
              }`}
            >
              {chip.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
