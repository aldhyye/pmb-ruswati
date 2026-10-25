"use client";

import React from "react";
import { FilterJenisPopover, type JenisOption } from "./filter-jenis-popover";
import { FilterPeriodePopover } from "./filter-periode-popover";
import { DataPanelMobileSheet } from "./data-panel-mobile-sheet";
import type { PresetPeriode } from "@/lib/periode";

export interface FilterItemConfig {
  id: string;
  label: string;
  component?: React.ReactNode;
}

export interface DataPanelToolbarProps {
  filters?: FilterItemConfig[] | React.ReactNode[];
  jenisOptions?: JenisOption[];
  currentJenis?: string;
  onSelectJenis?: (id: string) => void;
  jenisLabel?: string;
  jenisTitle?: string;

  enablePeriode?: boolean;
  currentDari?: string | null;
  currentSampai?: string | null;
  defaultPreset?: PresetPeriode;
  onApplyPeriode?: (dari?: string, sampai?: string) => void;

  extraDesktopToolbar?: React.ReactNode;
  extraMobileFilters?: React.ReactNode;

  activeCount: number;
  onResetAll?: () => void;
  align?: "left" | "right";
}

export function DataPanelToolbar({
  filters,
  jenisOptions,
  currentJenis,
  onSelectJenis,
  jenisLabel = "Jenis",
  jenisTitle,
  enablePeriode = false,
  currentDari,
  currentSampai,
  defaultPreset,
  onApplyPeriode,
  extraDesktopToolbar,
  extraMobileFilters,
  activeCount,
  onResetAll,
  align = "left",
}: DataPanelToolbarProps) {
  const hasExplicitFilters = Array.isArray(filters)
    ? filters.length > 0
    : Boolean(filters);

  const hasNonSearchFilters =
    hasExplicitFilters ||
    Boolean(jenisOptions && jenisOptions.length > 0 && onSelectJenis) ||
    Boolean(enablePeriode && onApplyPeriode) ||
    Boolean(extraDesktopToolbar) ||
    Boolean(extraMobileFilters);

  if (!hasNonSearchFilters) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      {/* Desktop Filters */}
      <div className="hidden sm:flex items-center gap-2">
        {jenisOptions && jenisOptions.length > 0 && onSelectJenis && (
          <FilterJenisPopover
            label={jenisLabel}
            title={jenisTitle}
            options={jenisOptions}
            currentJenis={currentJenis || "SEMUA"}
            onSelect={onSelectJenis}
            align={align}
          />
        )}

        {enablePeriode && onApplyPeriode && (
          <FilterPeriodePopover
            currentDari={currentDari}
            currentSampai={currentSampai}
            defaultPreset={defaultPreset}
            onApply={onApplyPeriode}
            align={align}
          />
        )}

        {extraDesktopToolbar}
      </div>

      {/* Mobile Filter Sheet Button */}
      <DataPanelMobileSheet
        activeCount={activeCount}
        jenisLabel={jenisTitle || jenisLabel}
        jenisOptions={jenisOptions}
        currentJenis={currentJenis}
        onSelectJenis={onSelectJenis}
        currentDari={currentDari}
        currentSampai={currentSampai}
        defaultPreset={defaultPreset}
        onApplyPeriode={enablePeriode ? onApplyPeriode : undefined}
        onResetAll={onResetAll}
        extraFilters={extraMobileFilters}
      />
    </div>
  );
}
