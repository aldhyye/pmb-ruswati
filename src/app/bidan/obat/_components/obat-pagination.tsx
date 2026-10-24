import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface ObatPaginationProps {
  from: number;
  to: number;
  totalCount: number;
  currentPage: number;
  totalPages: number;
  getPageUrl: (targetPage: number) => string;
}

export function ObatPagination({
  from,
  to,
  totalCount,
  currentPage,
  totalPages,
  getPageUrl,
}: ObatPaginationProps) {
  if (totalCount === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs sm:text-sm text-ink-2">
      <p className="tabular-nums">
        Menampilkan <span className="font-semibold text-ink">{from}</span>–
        <span className="font-semibold text-ink">{to}</span> dari{" "}
        <span className="font-semibold text-ink">{totalCount}</span> obat
      </p>

      {totalPages > 1 && (
        <nav aria-label="Paginasi obat" className="flex items-center gap-2">
          {currentPage > 1 ? (
            <Link
              href={getPageUrl(currentPage - 1)}
              className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-card text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <ArrowLeft size={16} aria-hidden />
              <span>Sebelumnya</span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-sunken text-ink-2/50 cursor-not-allowed"
            >
              <ArrowLeft size={16} aria-hidden />
              <span>Sebelumnya</span>
            </span>
          )}

          <span className="px-2 tabular-nums font-medium text-ink">
            Halaman {currentPage} dari {totalPages}
          </span>

          {currentPage < totalPages ? (
            <Link
              href={getPageUrl(currentPage + 1)}
              className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-card text-ink hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <span>Berikutnya</span>
              <ArrowRight size={16} aria-hidden />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1 px-3 min-h-12 rounded-md border border-line bg-sunken text-ink-2/50 cursor-not-allowed"
            >
              <span>Berikutnya</span>
              <ArrowRight size={16} aria-hidden />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
