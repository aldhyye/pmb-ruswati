import React from "react";
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DataPanelToolbar } from "../data-panel-toolbar";

describe("DataPanelToolbar Filter Rendering", () => {
  it("filters kosong -> tidak ada tombol Filter yang dirender", () => {
    // 1. Kasus filters kosong array
    const markupEmptyArray = renderToStaticMarkup(
      <DataPanelToolbar activeCount={0} filters={[]} />,
    );
    expect(markupEmptyArray).toBe("");
    expect(markupEmptyArray).not.toContain("Filter");
    expect(markupEmptyArray).not.toContain("mobile-filter-btn");

    // 2. Kasus tanpa props filter sama sekali (hanya daftar pencarian seperti pasien)
    const markupNoFilters = renderToStaticMarkup(
      <DataPanelToolbar activeCount={0} />,
    );
    expect(markupNoFilters).toBe("");
    expect(markupNoFilters).not.toContain("Filter");
  });

  it("filters ada atau jenis/periode aktif -> tombol Filter dirender", () => {
    // Kasus 1: Memiliki explicit filters
    const markupWithExplicit = renderToStaticMarkup(
      <DataPanelToolbar
        activeCount={0}
        filters={[{ id: "status", label: "Status" }]}
      />,
    );
    expect(markupWithExplicit).toContain("Filter");
    expect(markupWithExplicit).toContain("mobile-filter-btn");

    // Kasus 2: Memiliki jenisOptions & onSelectJenis
    const markupWithJenis = renderToStaticMarkup(
      <DataPanelToolbar
        activeCount={1}
        jenisOptions={[{ id: "SEMUA", label: "Semua" }]}
        onSelectJenis={() => {}}
      />,
    );
    expect(markupWithJenis).toContain("Filter");
    expect(markupWithJenis).toContain("mobile-filter-btn");
  });
});
