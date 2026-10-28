// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BidanNavMobile } from "../BidanNavMobile";
import { NAV_LAINNYA, NAV_SEMUA, NAV_UTAMA } from "../bidan-nav-items";

let pathnameSaatIni = "/bidan";
vi.mock("next/navigation", () => ({
  usePathname: () => pathnameSaatIni,
}));

describe("BidanNavMobile (bar bawah HP tidak sesak di 360px)", () => {
  beforeEach(() => {
    cleanup();
    pathnameSaatIni = "/bidan";
  });

  it("bar bawah hanya memuat 4 tujuan utama + Lainnya (maksimal 5 target)", () => {
    render(<BidanNavMobile />);
    const bar = screen.getByRole("navigation", { name: "Navigasi bawah mobile" });
    const target = [...within(bar).queryAllByRole("link"), ...within(bar).queryAllByRole("button")];
    expect(target.length).toBe(5);
    expect(NAV_UTAMA.length + 1).toBe(5);
  });

  it("semua tujuan tetap terjangkau: utama + Lainnya = seluruh menu sidebar", () => {
    expect([...NAV_UTAMA, ...NAV_LAINNYA].map((i) => i.href)).toEqual(
      NAV_SEMUA.map((i) => i.href),
    );
  });

  it("menu Lainnya berisi Obat, Laporan, Pengaturan, dan pemilih ukuran teks; Escape menutup", async () => {
    const user = userEvent.setup();
    render(<BidanNavMobile />);
    const tombol = screen.getByRole("button", { name: /Lainnya/ });
    expect(tombol.getAttribute("aria-expanded")).toBe("false");

    await user.click(tombol);
    const menu = screen.getByRole("dialog", { name: "Menu lainnya" });
    for (const label of ["Obat", "Laporan", "Pengaturan"]) {
      expect(within(menu).getByRole("link", { name: label })).toBeDefined();
    }
    expect(within(menu).getByLabelText("Besar")).toBeDefined();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Menu lainnya" })).toBeNull();
  });

  it("disembunyikan pada rute formulir/wizard", () => {
    pathnameSaatIni = "/bidan/pasien/baru";
    const { container } = render(<BidanNavMobile />);
    expect(container.innerHTML).toBe("");
  });
});
