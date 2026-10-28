// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BidanHeaderMobile } from "../BidanHeaderMobile";
import { NAV_SEMUA } from "../bidan-nav-items";

let pathnameSaatIni = "/bidan";
vi.mock("next/navigation", () => ({
  usePathname: () => pathnameSaatIni,
}));

const akun = (
  <>
    <p>bidan@contoh.id</p>
    <button type="button">Keluar</button>
  </>
);

function tampil() {
  return render(
    <>
      <button type="button">elemen di belakang</button>
      <BidanHeaderMobile akun={akun} />
    </>,
  );
}

describe("BidanHeaderMobile (tombol menu kiri atas + panel dari kiri)", () => {
  beforeEach(() => {
    cleanup();
    pathnameSaatIni = "/bidan";
    document.body.style.overflow = "";
  });

  it("awalnya hanya ada tombol menu; panel tertutup; tidak ada bar navigasi bawah", () => {
    tampil();
    const tombol = screen.getByRole("button", { name: "Buka menu" });
    expect(tombol.getAttribute("aria-expanded")).toBe("false");
    expect(tombol.getAttribute("aria-controls")).toBe("menu-navigasi-bidan");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByText("PMB Ruswati").tagName).toBe("P");
  });

  it("ketuk membuka panel berisi 7 tujuan + Keluar; aria-expanded berubah; fokus masuk panel", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));

    const panel = screen.getByRole("dialog", { name: "Menu navigasi bidan" });
    expect(panel.id).toBe("menu-navigasi-bidan");
    expect(screen.getByRole("button", { name: "Buka menu" }).getAttribute("aria-expanded")).toBe("true");

    expect(NAV_SEMUA.length).toBe(7);
    for (const item of NAV_SEMUA) {
      const tautan = within(panel).getByRole("link", { name: item.label });
      expect(tautan.getAttribute("href")).toBe(item.href);
    }
    expect(within(panel).getByRole("button", { name: "Keluar" })).toBeDefined();
    expect(within(panel).getByText("bidan@contoh.id")).toBeDefined();
    expect(panel.contains(document.activeElement)).toBe(true);
  });

  it("menandai halaman aktif dengan aria-current", async () => {
    pathnameSaatIni = "/bidan/pasien/abc";
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    const panel = screen.getByRole("dialog");
    expect(within(panel).getByRole("link", { name: "Pasien" }).getAttribute("aria-current")).toBe("page");
    expect(within(panel).getByRole("link", { name: "Beranda" }).getAttribute("aria-current")).toBeNull();
  });

  it("Escape menutup dan fokus kembali ke tombol menu", async () => {
    const user = userEvent.setup();
    tampil();
    const tombol = screen.getByRole("button", { name: "Buka menu" });
    await user.click(tombol);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(tombol);
  });

  it("tombol X dan ketuk lapisan gelap menutup", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    await user.click(screen.getByRole("button", { name: "Tutup menu" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    await user.click(screen.getByTestId("lapisan-menu"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("berpindah rute menutup panel otomatis", async () => {
    const user = userEvent.setup();
    const { rerender } = tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    expect(screen.getByRole("dialog")).toBeDefined();

    pathnameSaatIni = "/bidan/jadwal";
    rerender(
      <>
        <button type="button">elemen di belakang</button>
        <BidanHeaderMobile akun={akun} />
      </>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("fokus terkunci di panel: Tab dari yang terakhir ke pertama, Shift+Tab sebaliknya", async () => {
    const user = userEvent.setup();
    tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    const panel = screen.getByRole("dialog");

    const keluar = within(panel).getByRole("button", { name: "Keluar" });
    keluar.focus();
    await user.tab();
    expect(document.activeElement).toBe(within(panel).getByRole("button", { name: "Tutup menu" }));

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(keluar);
    expect(screen.getByRole("button", { name: "elemen di belakang" })).not.toBe(document.activeElement);
  });

  it("gulir badan terkunci saat terbuka dan dilepas saat tertutup", async () => {
    const user = userEvent.setup();
    tampil();
    expect(document.body.style.overflow).toBe("");
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("");
  });

  it("gulir badan dilepas bila komponen dilepas saat panel masih terbuka", async () => {
    const user = userEvent.setup();
    const { unmount } = tampil();
    await user.click(screen.getByRole("button", { name: "Buka menu" }));
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("");
  });
});
