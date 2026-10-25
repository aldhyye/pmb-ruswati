// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth", () => ({ requireBidan: vi.fn(), requireUser: vi.fn() }));
import { AncForm } from "../AncForm";
import * as ancSubmitHelper from "../anc/anc-submit-helper";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../anc/anc-submit-helper", () => ({
  submitAncVisit: vi.fn(),
}));

const mockActiveMedicines: ActiveMedicineOption[] = [
  {
    id: "med-paracetamol",
    nama: "Paracetamol 500mg",
    satuan: "tablet",
    stokTersedia: 100,
    batasMinimum: 10,
    kedaluwarsaTerdekat: "2027-12-31",
  },
];

describe("Uji Penjaga Alur Wizard ANC dan Validasi Obat", () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    vi.clearAllMocks();
    user = userEvent.setup();
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1024 });
    Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 768 });
    const store: Record<string, string> = {};
    Object.defineProperty(window, "localStorage", {
      value: {
        getItem: vi.fn((key: string) => store[key] || null),
        setItem: vi.fn((key: string, val: string) => { store[key] = val; }),
        removeItem: vi.fn((key: string) => { delete store[key]; }),
        clear: vi.fn(() => { Object.keys(store).forEach((k) => delete store[k]); }),
      },
      writable: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  async function isiLangkah1Dan2(container: HTMLElement) {
    // Langkah 1: Isi isian wajib
    const hphtInput = container.querySelector("#anc-hpht") as HTMLInputElement;
    const sisInput = container.querySelector("#anc-sistolik") as HTMLInputElement;
    const diaInput = container.querySelector("#anc-diastolik") as HTMLInputElement;
    const bbInput = container.querySelector("#anc-beratBadanKg") as HTMLInputElement;
    const tbInput = container.querySelector("#anc-tinggiBadanCm") as HTMLInputElement;

    fireEvent.change(hphtInput, { target: { value: "2026-05-01" } });
    fireEvent.change(sisInput, { target: { value: "120" } });
    fireEvent.change(diaInput, { target: { value: "80" } });
    fireEvent.change(bbInput, { target: { value: "55" } });
    fireEvent.change(tbInput, { target: { value: "160" } });

    // Lanjut ke Langkah 2
    const btnLanjut1 = screen.getByRole("button", { name: /Lanjut: Kehamilan/i });
    await user.click(btnLanjut1);

    // Langkah 2: Lanjut ke Langkah 3 (karena isFirstAnc=false, tidak butuh radio riwayat)
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Lanjut: Tinjau/i })).toBeDefined();
    });
    const btnLanjut2 = screen.getByRole("button", { name: /Lanjut: Tinjau/i });
    await user.click(btnLanjut2);

    // Sekarang berada di Langkah 3 (Obat)
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Obat", level: 1 })).toBeDefined();
    });
  }

  it("isi minimal wajib, langkah obat kosong, Simpan berhasil dipanggil tanpa kembali ke langkah 3", async () => {
    const submitSpy = vi.spyOn(ancSubmitHelper, "submitAncVisit").mockResolvedValue({});

    const { container } = render(
      <AncForm
        patientId="p-test-1"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2(container);

    // Langkah 3: Tekan "Lanjut tanpa obat"
    const btnLanjut3 = screen.getByRole("button", { name: /Lanjut tanpa obat/i });
    await user.click(btnLanjut3);

    // Langkah 4: Tinjau
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Tinjau", level: 1 })).toBeDefined();
    });

    // Tekan "Simpan Kunjungan"
    const btnSimpan = screen.getByRole("button", { name: /Simpan Kunjungan/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });

    // Pastikan tidak kembali ke langkah 3
    expect(screen.queryByRole("heading", { name: "Obat", level: 1 })).toBeNull();
  });

  it("panel penyusun terisi sebagian: muncul pesan di bawah panel, submit/lanjut dicegah", async () => {
    const { container } = render(
      <AncForm
        patientId="p-test-2"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2(container);

    // Ketik jumlah di panel penyusun tanpa menekan Tambah obat
    const inputJumlah = screen.getByLabelText(/Jumlah/i);
    await user.type(inputJumlah, "10");

    // Tekan Lanjut tanpa obat (atau Lanjut)
    const btnLanjut = screen.getByRole("button", { name: /Lanjut/i });
    await user.click(btnLanjut);

    // Pesan pencegahan harus muncul di bawah panel
    await waitFor(() => {
      expect(
        screen.getByText("Obat belum ditambahkan. Tekan 'Tambah obat' atau kosongkan isian."),
      ).toBeDefined();
    });

    // Langkah tetap di langkah 3
    expect(screen.getByRole("heading", { name: "Obat", level: 1 })).toBeDefined();
  });

  it("simpan dengan satu obat berhasil sampai ke action", async () => {
    const submitSpy = vi.spyOn(ancSubmitHelper, "submitAncVisit").mockResolvedValue({});

    const { container } = render(
      <AncForm
        patientId="p-test-3"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2(container);

    // Pilih obat dari stok (Paracetamol 500mg)
    const inputCari = container.querySelector("#pemilih-obat-desktop") as HTMLInputElement;
    fireEvent.click(inputCari);
    const opsiObat = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    fireEvent.click(opsiObat);

    const inputJumlah = screen.getByLabelText(/Jumlah/i);
    fireEvent.change(inputJumlah, { target: { value: "10" } });

    const btnTambah = screen.getAllByRole("button", { name: /Tambah obat/i })[0];
    fireEvent.click(btnTambah);

    // Obat muncul di daftar
    await waitFor(() => {
      expect(screen.getAllByText("Paracetamol 500mg").length).toBeGreaterThanOrEqual(1);
    });

    // Tekan Lanjut
    const btnLanjut = screen.getByRole("button", { name: /^Lanjut$/i });
    await user.click(btnLanjut);

    // Berada di langkah 4
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Tinjau", level: 1 })).toBeDefined();
    });

    // Tekan Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Kunjungan/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("pemetaan galat: respon server pada obat.0.jumlah menampilkan pesan di baris dan ringkasan tanpa putaran langkah", async () => {
    vi.spyOn(ancSubmitHelper, "submitAncVisit").mockResolvedValue({
      fieldErrors: {
        "obat.0.jumlah": ["Isi angka lebih dari 0."],
      },
    });

    const { container } = render(
      <AncForm
        patientId="p-test-4"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2(container);

    // Tambah 1 obat dari stok
    const inputCari = container.querySelector("#pemilih-obat-desktop") as HTMLInputElement;
    fireEvent.click(inputCari);
    const opsiObat = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    fireEvent.click(opsiObat);

    const inputJumlah = screen.getByLabelText(/Jumlah/i);
    fireEvent.change(inputJumlah, { target: { value: "10" } });
    const btnTambah = screen.getAllByRole("button", { name: /Tambah obat/i })[0];
    fireEvent.click(btnTambah);

    await waitFor(() => {
      expect(screen.getAllByText("Paracetamol 500mg").length).toBeGreaterThanOrEqual(1);
    });

    await user.click(screen.getByRole("button", { name: /^Lanjut$/i }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Tinjau", level: 1 })).toBeDefined();
    });

    // Tekan Simpan
    await user.click(screen.getByRole("button", { name: /Simpan Kunjungan/i }));

    // Setelah server merespon galat obat.0.jumlah:
    // 1. Wizard berpindah ke Langkah 3 karena itu langkah terlihat yang memuat galat
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Obat", level: 1 })).toBeDefined();
    });

    // 2. Di ringkasan atas (role="alert") tampil pesan terpetakan
    expect(screen.getByText(/Mohon periksa isian formulir/i)).toBeDefined();
    expect(screen.getByText("Obat (baris 1): Isi angka lebih dari 0.")).toBeDefined();

    // 3. Pada baris obat ke-1 terdapat tanda dan pesan error
    expect(screen.getAllByText("Isi angka lebih dari 0.").length).toBeGreaterThanOrEqual(1);
  });
});
