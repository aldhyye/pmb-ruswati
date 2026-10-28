// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UkuranTeksPilihan } from "../UkuranTeksPilihan";
import { bacaUkuranTeksDariCookie } from "@/lib/ukuran-teks";

function resetPenyimpanan() {
  delete document.documentElement.dataset.ukuranTeks;
  document.cookie = "pmb_ukuran_teks=; path=/; max-age=0";
}

describe("UkuranTeksPilihan (jalur nyata: komponen → atribut root → cookie)", () => {
  beforeEach(() => {
    cleanup();
    resetPenyimpanan();
  });

  it("default Normal tercentang bila belum ada pilihan", () => {
    render(<UkuranTeksPilihan />);
    expect((screen.getByLabelText("Normal") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Besar") as HTMLInputElement).checked).toBe(false);
  });

  it("memilih Besar memasang atribut data-ukuran-teks dan menyimpan cookie", async () => {
    const user = userEvent.setup();
    render(<UkuranTeksPilihan />);

    await user.click(screen.getByLabelText("Besar"));

    expect(document.documentElement.dataset.ukuranTeks).toBe("besar");
    expect(bacaUkuranTeksDariCookie(document.cookie)).toBe("besar");
    expect((screen.getByLabelText("Besar") as HTMLInputElement).checked).toBe(true);
  });

  it("kembali ke Normal; dua pemilih di halaman yang sama tetap sinkron", async () => {
    const user = userEvent.setup();
    render(
      <>
        <UkuranTeksPilihan />
        <UkuranTeksPilihan ringkas />
      </>,
    );

    const besar = screen.getAllByLabelText("Besar");
    await user.click(besar[0]);
    expect((besar[1] as HTMLInputElement).checked).toBe(true);

    await user.click(screen.getAllByLabelText("Normal")[1]);
    expect(document.documentElement.dataset.ukuranTeks).toBe("normal");
    expect((besar[0] as HTMLInputElement).checked).toBe(false);
  });

  it("nilai atribut root yang rusak diperlakukan sebagai Normal", () => {
    document.documentElement.dataset.ukuranTeks = "raksasa";
    render(<UkuranTeksPilihan />);
    expect((screen.getByLabelText("Normal") as HTMLInputElement).checked).toBe(true);
  });
});
