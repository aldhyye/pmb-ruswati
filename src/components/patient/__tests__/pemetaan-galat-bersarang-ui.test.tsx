// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AncForm } from "../AncForm";
import { UmumForm } from "../umum/UmumForm";
import * as ancActions from "@/app/bidan/pasien/[id]/kunjungan/anc/actions";
import * as umumActions from "@/app/bidan/pasien/[id]/kunjungan/umum/actions";
import type { ActiveMedicineOption } from "@/components/obat-diberikan/types";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireBidan: vi.fn().mockResolvedValue({ id: "bidan-1", role: "BIDAN" }),
  requireUser: vi.fn().mockResolvedValue({ id: "bidan-1", role: "BIDAN" }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {},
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

describe("Uji Pemetaan Galat Bersarang ke Baris dan Ringkasan UI", () => {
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

  it("ANC Form: Galat bersarang server pada obat tampil di ringkasan dan penanda baris tanpa lompat langkah tanpa pesan", async () => {
    // Mock action mengembalikan fieldErrors bersarang
    vi.spyOn(ancActions, "createAncVisitAction").mockResolvedValue({
      fieldErrors: {
        "medicines.0.jumlah": ["Paracetamol 500mg (baris 1): jumlah harus lebih dari 0."],
      },
    });

    const { container } = render(
      <AncForm
        patientId="patient-1"
        patientNama="Ibu Aminah"
        rmSeq={1}
        isFirstAnc={false}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Langkah 1
    fireEvent.change(container.querySelector("input[name='hpht']") as HTMLInputElement, { target: { value: "2026-05-01" } });
    fireEvent.change(container.querySelector("input[name='sistolik']") as HTMLInputElement, { target: { value: "120" } });
    fireEvent.change(container.querySelector("input[name='diastolik']") as HTMLInputElement, { target: { value: "80" } });
    fireEvent.change(container.querySelector("input[name='beratBadanKg']") as HTMLInputElement, { target: { value: "55" } });
    fireEvent.change(container.querySelector("input[name='tinggiBadanCm']") as HTMLInputElement, { target: { value: "155" } });
    await user.click(screen.getByRole("button", { name: /Lanjut: Kehamilan/i }));

    // Langkah 2
    await waitFor(() => screen.getByRole("heading", { name: "Kehamilan", level: 1 }));
    await user.click(screen.getByRole("button", { name: /Lanjut: Tinjau/i }));

    // Langkah 3: Tambah obat
    await waitFor(() => screen.getByRole("heading", { name: "Obat", level: 1 }));
    const inputCari = container.querySelector("#pemilih-obat-desktop") as HTMLInputElement;
    fireEvent.click(inputCari);
    const opsiObat = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    fireEvent.click(opsiObat);

    fireEvent.change(screen.getByLabelText(/Jumlah/i), { target: { value: "10" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Tambah obat/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText("Paracetamol 500mg").length).toBeGreaterThanOrEqual(1);
    });

    // Langkah 4: Tinjau & Simpan
    await user.click(screen.getByRole("button", { name: /^Lanjut$/i }));
    await waitFor(() => screen.getByRole("heading", { name: "Tinjau", level: 1 }));
    await user.click(screen.getByRole("button", { name: /Simpan Kunjungan/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts.length).toBeGreaterThanOrEqual(1);
      const allText = alerts.map((a) => a.textContent).join(" ");
      expect(allText).toContain("Paracetamol 500mg (baris 1): jumlah harus lebih dari 0.");
      expect(screen.getByRole("heading", { name: "Obat", level: 1 })).toBeDefined();
    });
  });

  it("Umum Form: Galat bersarang server pada obat tampil di ringkasan dan penanda baris", async () => {
    vi.spyOn(umumActions, "createGeneralVisitAction").mockResolvedValue({
      fieldErrors: {
        "medicines.0.jumlah": ["Paracetamol 500mg (baris 1): jumlah harus lebih dari 0."],
      },
    });

    const { container } = render(
      <UmumForm
        patient={{ id: "patient-1", nama: "Ibu Aminah", rmSeq: 1, tanggalLahir: "1995-05-15", jenisKelamin: "PEREMPUAN" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    // Isi keluhan
    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Demam meriang" } });

    // Tambah obat
    const inputCari = container.querySelector("#pemilih-obat-desktop") as HTMLInputElement;
    fireEvent.click(inputCari);
    const opsiObat = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    fireEvent.click(opsiObat);

    fireEvent.change(screen.getByLabelText(/Jumlah/i), { target: { value: "10" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Tambah obat/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText("Paracetamol 500mg").length).toBeGreaterThanOrEqual(1);
    });

    // Simpan
    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    // Tampil di ringkasan alert dan baris
    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts.length).toBeGreaterThanOrEqual(1);
      const allText = alerts.map((a) => a.textContent).join(" ");
      expect(allText).toContain("Paracetamol 500mg (baris 1): jumlah harus lebih dari 0.");
    });
  });

  it("Umum Form: Galat obat tak terpetakan tampil di ringkasan sebagai 'Terdapat kesalahan pada obat (baris 1)'", async () => {
    vi.spyOn(umumActions, "createGeneralVisitAction").mockResolvedValue({
      fieldErrors: {
        "medicines.0": ["Data tidak valid"],
      },
    });

    const { container } = render(
      <UmumForm
        patient={{ id: "patient-1", nama: "Ibu Aminah", rmSeq: 1, tanggalLahir: "1995-05-15", jenisKelamin: "PEREMPUAN" }}
        activeMedicines={mockActiveMedicines}
      />,
    );

    const inputKeluhan = container.querySelector("textarea[name='keluhan']") as HTMLTextAreaElement;
    fireEvent.change(inputKeluhan, { target: { value: "Demam meriang" } });

    const btnSimpan = screen.getByRole("button", { name: /Simpan Rekam Medis Umum/i });
    await user.click(btnSimpan);

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(alerts.length).toBeGreaterThanOrEqual(1);
      const allText = alerts.map((a) => a.textContent).join(" ");
      expect(allText).toContain("Terdapat kesalahan pada obat (baris 1)");
    });
  });
});
