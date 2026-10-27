"use client";

import React, { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { DataPanelToolbar, type FilterItemConfig } from "./data-panel-toolbar";
import { ActiveFilterChips, type ActiveChipItem } from "./active-filter-chips";
import { ResultSummary } from "./ResultSummary";
import { Pagination } from "./Pagination";
import type { JenisOption } from "./filter-jenis-popover";
import type { PresetPeriode } from "@/lib/periode";
import type { PaginasiResult } from "@/lib/paginasi";

export interface DataPanelProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  toolbarInline?: boolean;

  searchPlaceholder?: string;
  searchValue?: string;
  enableSearch?: boolean;

  filters?: FilterItemConfig[] | React.ReactNode[];
  jenisOptions?: JenisOption[];
  currentJenis?: string;
  filterLabel?: string;
  filterTitle?: string;
  filterParamName?: string;
  defaultOptionId?: string;

  enablePeriode?: boolean;
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultPreset?: PresetPeriode;

  extraDesktopToolbar?: React.ReactNode;
  extraMobileFilters?: React.ReactNode;

  activeChips?: ActiveChipItem[];
  onResetAll?: () => void;

  paginasi?: PaginasiResult;
  paginasiParamName?: string;
  entityName?: string;

  children: React.ReactNode;
}

export function DataPanel({
  title,
  description,
  action,
  toolbarInline = false,
  searchPlaceholder = "Cari data...",
  searchValue = "",
  enableSearch = false,
  filters,
  jenisOptions,
  currentJenis,
  filterLabel = "Jenis",
  filterTitle,
  filterParamName = "jenis",
  defaultOptionId,
  enablePeriode = false,
  currentDari,
  currentSampai,
  defaultPreset,
  extraDesktopToolbar,
  extraMobileFilters,
  activeChips = [],
  onResetAll,
  paginasi,
  paginasiParamName = "hal",
  entityName = "data",
  children,
}: DataPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [localSearch, setLocalSearch] = useState(searchValue);

  const pushUrl = (params: URLSearchParams) => {
    const q = params.toString();
    const url = q ? `${pathname}?${q}` : pathname;
    startTransition(() => {
      router.push(url);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = localSearch.trim();
    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    params.delete(paginasiParamName);
    pushUrl(params);
  };

  const handleSelectJenis = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const isDefault = defaultOptionId
      ? id.toLowerCase() === defaultOptionId.toLowerCase()
      : id.toUpperCase() === "SEMUA" || id.toLowerCase() === "semua";

    if (isDefault) {
      params.delete(filterParamName);
    } else {
      params.set(filterParamName, id);
    }
    params.delete(paginasiParamName);
    pushUrl(params);
  };

  const handleApplyPeriode = (dari?: string, sampai?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (dari) params.set("dari", dari);
    else params.delete("dari");

    if (sampai) params.set("sampai", sampai);
    else params.delete("sampai");

    params.delete(paginasiParamName);
    pushUrl(params);
  };

  const handleReset = () => {
    if (onResetAll) {
      onResetAll();
    } else {
      setLocalSearch("");
      startTransition(() => {
        router.push(pathname);
      });
    }
  };

  const toolbarProps = {
    filters,
    jenisOptions,
    currentJenis,
    onSelectJenis: handleSelectJenis,
    jenisLabel: filterLabel,
    jenisTitle: filterTitle,
    enablePeriode,
    currentDari,
    currentSampai,
    defaultPreset,
    onApplyPeriode: handleApplyPeriode,
    extraDesktopToolbar,
    extraMobileFilters,
    activeCount: activeChips.length,
    onResetAll: handleReset,
  };

  const hasExplicitFilters = Array.isArray(filters)
    ? filters.length > 0
    : Boolean(filters);

  const hasNonSearchFilters =
    hasExplicitFilters ||
    Boolean(jenisOptions && jenisOptions.length > 0) ||
    Boolean(enablePeriode) ||
    Boolean(extraDesktopToolbar) ||
    Boolean(extraMobileFilters);

  const hasToolbar = enableSearch || hasNonSearchFilters;

  return (
    <div className="bg-card border border-line rounded-xl overflow-hidden shadow-none space-y-0">
      {/* KEPALA PANEL */}
      <div className="p-4 sm:p-5 border-b border-line space-y-3.5">
        {(title || action || toolbarInline) && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              {title && (
                <div className="text-base sm:text-lg font-semibold text-ink">
                  {title}
                </div>
              )}
              {description && (
                <p className="text-xs sm:text-sm text-ink-2 mt-0.5">
                  {description}
                </p>
              )}
            </div>

            {toolbarInline && hasToolbar ? (
              <DataPanelToolbar {...toolbarProps} align="right" />
            ) : (
              action && <div className="shrink-0">{action}</div>
            )}
          </div>
        )}

        {/* Baris Perkakas 40px Desktop */}
        {!toolbarInline && hasToolbar && (
          <div className="flex flex-wrap items-center gap-2.5">
            {enableSearch && (
              <form
                onSubmit={handleSearchSubmit}
                className={`relative min-w-0 max-w-full ${
                  hasNonSearchFilters
                    ? "flex-1 sm:flex-[0_1_260px] sm:max-w-65"
                    : "w-full sm:flex-[0_1_260px] sm:max-w-65"
                }`}
              >
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2 pointer-events-none"
                  aria-hidden
                />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-line bg-card text-xs sm:text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                />
              </form>
            )}

            <DataPanelToolbar {...toolbarProps} align="left" />
          </div>
        )}

        <ActiveFilterChips chips={activeChips} onReset={handleReset} />
      </div>

      {/* ISI PANEL DENGAN TRANSISI HALUS & MIN-HEIGHT */}
      <div
        className={`min-h-50 transition-opacity duration-150 ${
          isPending ? "opacity-60 pointer-events-none" : "opacity-100"
        }`}
        aria-busy={isPending}
      >
        {children}
      </div>

      {/* KAKI PANEL */}
      {paginasi && (
        <div className="p-4 sm:p-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <ResultSummary
            dari={paginasi.dari}
            sampai={paginasi.sampai}
            total={paginasi.total}
            entityName={entityName}
          />
          <div className="shrink-0">
            <Pagination
              halaman={paginasi.halaman}
              totalHalaman={paginasi.totalHalaman}
              paramName={paginasiParamName}
            />
          </div>
        </div>
      )}
    </div>
  );
}
