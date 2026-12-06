// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UmumForm } from "../umum/UmumForm";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";
import { parsePureUtcDate } from "@/lib/pregnancy";

const mockRedirect = vi.fn();
vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireBidan: vi.fn().mockResolvedValue({ id: "bidan-1", role: "BIDAN" }),
  requireUser: vi.fn().mockResolvedValue({ id: "bidan-1", role: "BIDAN" }),
}));

const mockTx = {
  medicalRecord: {
    create: vi.fn().mockResolvedValue({ id: "rec-umum-1" }),
  },
  recordMedicine: {
    create: vi.fn().mockResolvedValue({ id: "rec-med-1" }),
  },
  stockBatch: {
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  medicine: {
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
      if (where.id === "med-strip") {
        return Promise.resolve({
          id: "med-strip",
          nama: "Amoxicillin 500mg",
          satuan: "strip",
          stok: 50,
          aktif: true,
          batches: [{ id: "b-1", kedaluwarsa: parsePureUtcDate("2027-12-31"), jumlahSisa: 50 }],
        });
      }
      return Promise.resolve({
        id: "med-paracetamol",
        nama: "Paracetamol 500mg",
        satuan: "tablet",
        stok: 100,
        aktif: true,
        batches: [{ id: "b-2", kedaluwarsa: parsePureUtcDate("2027-12-31"), jumlahSisa: 100 }],
      });
    }),
  },
  stockMovement: {
    create: vi.fn().mockResolvedValue({ id: "mov-1" }),
  },
  appointment: {
    updateMany: vi.fn().mockResolvedValue({ count: 0 }),
  },
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    patient: {
      findUnique: vi.fn().mockResolvedValue({
        id: "patient-1",
        nama: "Ibu Aminah",
        jenisKelamin: "PEREMPUAN",
        tanggalLahir: new Date("1995-05-15"),
        aktif: true,
      }),
    },
    $transaction: vi.fn().mockImplementation((cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
  },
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
  {
    id: "med-strip",
    nama: "Amoxicillin 500mg",
    satuan: "strip",
    stokTersedia: 50,
    batasMinimum: 5,
    kedaluwarsaTerdekat: "2027-12-31",
  },
];

describe("Uji Jalur Nyata Form Umum (Komponen -> Payload -> Skema Server -> Action)", () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    vi.clearAllMocks();
    user = userEvent.setup();
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1024 });
    Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 768 });
  });

  afterEach(() => {
    cleanup();
  });

  it("Kasus Otomatis: Kirim isian minimal Umum DAN 1 obat stok (satuan sama) berhasil sampai redirect sukses", async () => {
    const { container } = render(
      <UmumForm
        patient={{ id: "patient-1", nama: "Ibu Aminah", rmSeq: 1, tanggalLahir: "1995-05-15", jenisKelamin: "PEREMPUAN" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi minimal: keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Demam dan pusing sejak 2 hari" } });

    // Tambah obat Paracetamol 500mg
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

    // Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(mockTx.medicalRecord.create).toHaveBeenCalled();
      expect(mockTx.stockBatch.updateMany).toHaveBeenCalled();
      expect(mockRedirect).toHaveBeenCalledWith(expect.stringContaining("/sukses"));
    });
  });

  it("Kasus Manual & Custom: 2 baris obat (manual kurangi stok + custom) berhasil disimpan", async () => {
    const { container } = render(
      <UmumForm
        patient={{ id: "patient-1", nama: "Ibu Aminah", rmSeq: 1, tanggalLahir: "1995-05-15", jenisKelamin: "PEREMPUAN" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Batuk pilek" } });

    // Baris 1: Amoxicillin (satuan strip), beri 10 tablet, kurangi stok 1
    const inputCari = container.querySelector("#pemilih-obat-desktop") as HTMLInputElement;
    fireEvent.click(inputCari);
    const opsiAmox = await screen.findByRole("option", { name: /Amoxicillin 500mg/i });
    fireEvent.click(opsiAmox);

    fireEvent.change(screen.getByLabelText(/Jumlah/i), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText(/Satuan/i), { target: { value: "tablet" } });

    await waitFor(() => {
      expect(screen.getByLabelText(/Kurangi stok/i)).toBeDefined();
    });
    fireEvent.change(screen.getByLabelText(/Kurangi stok/i), { target: { value: "1" } });

    fireEvent.click(screen.getAllByRole("button", { name: /Tambah obat/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText("Amoxicillin 500mg").length).toBeGreaterThanOrEqual(1);
    });

    // Baris 2: Obat lain (custom)
    fireEvent.change(inputCari, { target: { value: "Vitamin B Complex" } });
    const btnCustom = await screen.findByRole("button", {
      name: /Catat sebagai obat lain/i,
    });
    fireEvent.click(btnCustom);

    fireEvent.change(screen.getByLabelText(/Jumlah/i), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText(/Satuan/i), { target: { value: "botol" } });

    fireEvent.click(screen.getAllByRole("button", { name: /Tambah obat/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText("Vitamin B Complex").length).toBeGreaterThanOrEqual(1);
    });

    // Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      expect(mockTx.medicalRecord.create).toHaveBeenCalled();
      expect(mockTx.recordMedicine.create).toHaveBeenCalledTimes(2);
      expect(mockRedirect).toHaveBeenCalledWith(expect.stringContaining("/sukses"));
    });
  });
});
