// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth", () => ({ requireBidan: vi.fn(), requireUser: vi.fn() }));
import { UmumForm } from "../umum/UmumForm";
import * as umumSubmitHelper from "../umum/umum-submit-helper";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("../umum/umum-submit-helper", () => ({
  submitGeneralVisit: vi.fn(),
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

const mockPatient = {
  id: "patient-umum-1",
  nomorRm: "RM-2026-0001",
  rmSeq: 1,
  nama: "Bpk Budi",
  tanggalLahir: "1990-01-01",
  jenisKelamin: "LAKI_LAKI",
};

describe("Uji Penjaga Formulir Pemeriksaan Umum dan Validasi Obat", () => {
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

  it("isi minimal wajib (keluhan), tanpa obat, Simpan berhasil dipanggil", async () => {
    const submitSpy = vi.spyOn(umumSubmitHelper, "submitGeneralVisit").mockResolvedValue({});

    const { container } = render(
      <UmumForm
        patient={{ ...mockPatient, id: "p-umum-test-1" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Demam sejak 2 hari yang lalu" } });

    // Tekan Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("panel penyusun terisi sebagian: muncul pesan di bawah panel, Simpan dicegah", async () => {
    const submitSpy = vi.spyOn(umumSubmitHelper, "submitGeneralVisit").mockResolvedValue({});

    const { container } = render(
      <UmumForm
        patient={{ ...mockPatient, id: "p-umum-test-2" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Batuk pilek" } });

    // Ketik jumlah di panel penyusun tanpa menekan Tambah obat
    const inputJumlah = screen.getByLabelText(/Jumlah/i);
    fireEvent.change(inputJumlah, { target: { value: "10" } });

    // Tekan Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    // Harus muncul peringatan pencegahan
    await waitFor(() => {
      expect(
        screen.getByText("Obat belum ditambahkan. Tekan 'Tambah obat' atau kosongkan isian."),
      ).toBeDefined();
    });

    // Action tidak boleh dipanggil
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it("simpan dengan satu obat berhasil sampai ke action", async () => {
    const submitSpy = vi.spyOn(umumSubmitHelper, "submitGeneralVisit").mockResolvedValue({});

    const { container } = render(
      <UmumForm
        patient={{ ...mockPatient, id: "p-umum-test-3" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Sakit kepala" } });

    // Tambah 1 obat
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

    // Tekan Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("pemetaan galat: respon server bergalat pada obat.0.jumlah menampilkan pesan di baris dan ringkasan", async () => {
    vi.spyOn(umumSubmitHelper, "submitGeneralVisit").mockResolvedValue({
      fieldErrors: {
        "obat.0.jumlah": ["Isi angka lebih dari 0."],
      },
    });

    const { container } = render(
      <UmumForm
        patient={{ ...mockPatient, id: "p-umum-test-4" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Sakit tenggorokan" } });

    // Tambah 1 obat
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

    // Tekan Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    // Pesan error harus muncul di ringkasan alert atas
    await waitFor(() => {
      expect(screen.getByText(/Mohon periksa isian formulir/i)).toBeDefined();
    });
    expect(screen.getByText("Obat (baris 1): Isi angka lebih dari 0.")).toBeDefined();

    // Pesan error juga muncul di baris obat
    expect(screen.getAllByText("Isi angka lebih dari 0.").length).toBeGreaterThanOrEqual(1);
  });
});
