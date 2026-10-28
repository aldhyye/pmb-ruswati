"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  halaman: number;
  totalHalaman: number;
  paramName?: string;
}

export function Pagination({
  halaman,
  totalHalaman,
  paramName = "hal",
}: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalHalaman <= 1) return null;

  const navigateToPage = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (target <= 1) {
      params.delete(paramName);
    } else {
      params.set(paramName, String(target));
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  // Hitung range nomor halaman desktop (dengan elipsis)
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    if (totalHalaman <= 7) {
      for (let i = 1; i <= totalHalaman; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (halaman > 3) {
      pages.push("ellipsis");
    }

    const start = Math.max(2, halaman - 1);
    const end = Math.min(totalHalaman - 1, halaman + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (halaman < totalHalaman - 2) {
      pages.push("ellipsis");
    }
    pages.push(totalHalaman);

    return pages;
  };

  const isPrevDisabled = halaman <= 1;
  const isNextDisabled = halaman >= totalHalaman;

  return (
    <nav
      aria-label="Penomoran halaman"
      className="flex items-center justify-between gap-4 pt-4 border-t border-line"
    >
      {/* Tampilan Mobile: Halaman X dari Y & tombol 48px */}
      <div className="flex sm:hidden items-center justify-between w-full">
        <button
          type="button"
          onClick={() => navigateToPage(halaman - 1)}
          disabled={isPrevDisabled}
          aria-disabled={isPrevDisabled}
          className="inline-flex items-center justify-center gap-1 min-h-12 px-4 rounded-xl text-xs font-semibold bg-white border border-line text-ink hover:bg-sunken disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <ChevronLeft size={16} aria-hidden />
          <span>Sebelumnya</span>
        </button>

        <span className="text-xs font-medium text-ink-2 tabular-nums">
          Halaman {halaman} dari {totalHalaman}
        </span>

        <button
          type="button"
          onClick={() => navigateToPage(halaman + 1)}
          disabled={isNextDisabled}
          aria-disabled={isNextDisabled}
          className="inline-flex items-center justify-center gap-1 min-h-12 px-4 rounded-xl text-xs font-semibold bg-white border border-line text-ink hover:bg-sunken disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        >
          <span>Berikutnya</span>
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>

      {/* Tampilan Desktop: Angka halaman + Elipsis */}
      <div className="hidden sm:flex items-center justify-between w-full">
        <button
          type="button"
          onClick={() => navigateToPage(halaman - 1)}
          disabled={isPrevDisabled}
          aria-disabled={isPrevDisabled}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-line text-ink hover:bg-sunken disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
        >
          <ChevronLeft size={15} aria-hidden />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-1">
          {getPageNumbers().map((item, idx) => {
            if (item === "ellipsis") {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="w-9 h-9 flex items-center justify-center text-xs text-ink-2"
                >
                  &hellip;
                </span>
              );
            }

            const isCurrent = item === halaman;
            return (
              <button
                key={item}
                type="button"
                onClick={() => navigateToPage(item)}
                aria-current={isCurrent ? "page" : undefined}
                className={`min-w-9 h-9 px-2 text-xs font-semibold rounded-lg border transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  isCurrent
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-ink border-line hover:bg-sunken"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navigateToPage(halaman + 1)}
          disabled={isNextDisabled}
          aria-disabled={isNextDisabled}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-line text-ink hover:bg-sunken disabled:opacity-40 disabled:pointer-events-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 min-h-11"
        >
          <span>Berikutnya</span>
          <ChevronRight size={15} aria-hidden />
        </button>
      </div>
    </nav>
  );
}
