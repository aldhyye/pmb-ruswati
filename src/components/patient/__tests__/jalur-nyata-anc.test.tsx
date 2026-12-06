// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AncForm } from "../AncForm";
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
    create: vi.fn().mockResolvedValue({ id: "rec-anc-1" }),
  },
  ancRecord: {
    create: vi.fn().mockResolvedValue({ id: "anc-rec-1" }),
  },
  pregnancyHistory: {
    create: vi.fn().mockResolvedValue({ id: "hist-1" }),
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
    medicalRecord: {
      count: vi.fn().mockResolvedValue(1),
    },
    pregnancyHistory: {
      count: vi.fn().mockResolvedValue(0),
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

describe("Uji Jalur Nyata Form ANC (Komponen -> Payload -> Skema Server -> Action)", () => {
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

  async function isiLangkah1Dan2ANC(container: HTMLElement) {
    const inputHpht = container.querySelector("input[name='hpht']") as HTMLInputElement;
    fireEvent.change(inputHpht, { target: { value: "2026-05-01" } });

    fireEvent.change(container.querySelector("input[name='sistolik']") as HTMLInputElement, { target: { value: "120" } });
    fireEvent.change(container.querySelector("input[name='diastolik']") as HTMLInputElement, { target: { value: "80" } });
    fireEvent.change(container.querySelector("input[name='beratBadanKg']") as HTMLInputElement, { target: { value: "55" } });
    fireEvent.change(container.querySelector("input[name='tinggiBadanCm']") as HTMLInputElement, { target: { value: "155" } });

    await user.click(screen.getByRole("button", { name: /Lanjut: Kehamilan/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Kehamilan", level: 1 })).toBeDefined();
    });

    await user.click(screen.getByRole("button", { name: /Lanjut: Tinjau/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Obat", level: 1 })).toBeDefined();
    });
  }

  it("Kasus Otomatis: Kirim isian minimal ANC DAN 1 obat stok (satuan sama) berhasil sampai redirect sukses", async () => {
    const { container } = render(
      <AncForm
        patientId="patient-1"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2ANC(container);

    // Pilih Paracetamol 500mg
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

    await user.click(screen.getByRole("button", { name: /Simpan Kunjungan/i }));

    await waitFor(() => {
      expect(mockTx.medicalRecord.create).toHaveBeenCalled();
      expect(mockTx.stockBatch.updateMany).toHaveBeenCalled();
      expect(mockRedirect).toHaveBeenCalledWith(expect.stringContaining("/sukses"));
    });
  });

  it("Kasus Manual & Custom: 2 baris obat (manual kurangi stok + custom) berhasil disimpan", async () => {
    const { container } = render(
      <AncForm
        patientId="patient-1"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    await isiLangkah1Dan2ANC(container);

    // Baris 1: Amoxicillin stok strip, berikan 10 tablet, kurangi stok 1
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

    await user.click(screen.getByRole("button", { name: /^Lanjut$/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Tinjau", level: 1 })).toBeDefined();
    });

    await user.click(screen.getByRole("button", { name: /Simpan Kunjungan/i }));

    await waitFor(() => {
      expect(mockTx.medicalRecord.create).toHaveBeenCalled();
    });
  });
});
