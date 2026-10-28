"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ObatFilterType } from "@/lib/queries/obat";

const filterOptions: { label: string; value: ObatFilterType }[] = [
  { label: "Semua", value: "semua" },
  { label: "Menipis", value: "menipis" },
  { label: "Hampir kedaluwarsa", value: "hampir" },
  { label: "Kedaluwarsa", value: "kedaluwarsa" },
];

export function ObatFilterChips() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentFilter = (searchParams.get("filter") as ObatFilterType) || "semua";

  const handleSelectFilter = (filter: ObatFilterType) => {
    const params = new URLSearchParams(searchParams.toString());
    if (filter === "semua") {
      params.delete("filter");
    } else {
      params.set("filter", filter);
    }
    params.delete("page");

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div
      role="group"
      aria-label="Filter status stok obat"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {filterOptions.map((opt) => {
        const active = currentFilter === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => handleSelectFilter(opt.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm border whitespace-nowrap transition-colors min-h-11 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
              active
                ? "bg-teal-700 text-white border-teal-700"
                : "bg-card text-ink-2 hover:text-ink hover:bg-sunken border-line"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
