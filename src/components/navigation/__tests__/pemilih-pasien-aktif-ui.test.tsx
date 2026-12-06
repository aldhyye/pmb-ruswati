// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PemilihPasienAktif } from "../PemilihPasienAktif";

const mockGantiPasienAktifAction = vi.fn().mockResolvedValue(undefined);
let mockPathname = "/pasien";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("@/app/pasien/actions", () => ({
  gantiPasienAktifAction: (...args: unknown[]) =>
    mockGantiPasienAktifAction(...args),
}));

describe("PemilihPasienAktif UI (Satu Pintu Masuk)", () => {
  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    mockPathname = "/pasien";
  });

  it("untuk akun dengan 1 pasien, menampilkan nama dan SATU tautan ke Kelola anggota keluarga tanpa dropdown", () => {
    render(
      <PemilihPasienAktif
        patients={[{ id: "p1", nama: "Siti Rahmawati" }]}
        activePatientId="p1"
      />,
    );

    expect(screen.getByText("Siti Rahmawati")).toBeDefined();
    const kelolaLink = screen.getByRole("link", { name: "Kelola anggota keluarga" });
    expect(kelolaLink).toBeDefined();
    expect(kelolaLink.getAttribute("href")).toBe("/pasien/keluarga");

    // Dilarang ada tombol / link tambah anggota
    expect(screen.queryByText("+ Tambah anggota")).toBeNull();
    expect(screen.queryByText(/Tambah/i)).toBeNull();
  });

  it("untuk akun dengan banyak pasien, dropdown hanya memiliki SATU tautan ke Kelola Anggota Keluarga", async () => {
    const user = userEvent.setup();
    render(
      <PemilihPasienAktif
        patients={[
          { id: "p1", nama: "Siti Rahmawati", infoRingkas: "Dewasa • 28 thn" },
          { id: "p2", nama: "Bayi Siti", infoRingkas: "Balita • 6 bln" },
        ]}
        activePatientId="p1"
      />,
    );

    const triggerBtn = screen.getByRole("button", { name: /Pilih anggota keluarga aktif/i });
    expect(triggerBtn).toBeDefined();

    await user.click(triggerBtn);

    // Dialog menu terbuka
    expect(screen.getByText("Pilih Anggota Keluarga")).toBeDefined();
    expect(screen.getByText("Bayi Siti")).toBeDefined();

    // Pastikan hanya ada SATU tautan ke /pasien/keluarga dan itu adalah Kelola Anggota Keluarga
    const links = screen.getAllByRole("link");
    expect(links.length).toBe(1);
    expect(links[0].getAttribute("href")).toBe("/pasien/keluarga");
    expect(links[0].textContent).toContain("Kelola Anggota Keluarga");

    // Tidak boleh ada link atau teks tambah anggota
    expect(screen.queryByText("Tambah Anggota Baru")).toBeNull();
    expect(screen.queryByText(/\+ Tambah/i)).toBeNull();
  });

  it("klik anggota keluarga pada dropdown memanggil gantiPasienAktifAction dengan patientId yang benar tanpa unmount form prematur", async () => {
    const user = userEvent.setup();
    mockPathname = "/pasien/riwayat";

    let resolveAction: (() => void) | undefined;
    mockGantiPasienAktifAction.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );

    render(
      <PemilihPasienAktif
        patients={[
          { id: "p1", nama: "Siti Rahmawati", infoRingkas: "Dewasa • 28 thn" },
          { id: "p2", nama: "Bayi Siti", infoRingkas: "Balita • 6 bln" },
        ]}
        activePatientId="p1"
      />,
    );

    const triggerBtn = screen.getByRole("button", {
      name: /Pilih anggota keluarga aktif/i,
    });
    await user.click(triggerBtn);

    const tombolAnggota = screen.getByRole("button", { name: /Bayi Siti/i });
    const form = tombolAnggota.closest("form") as HTMLFormElement;
    expect(form).not.toBeNull();

    // Klik anggota — saat action masih berjalan (belum selesai), form tidak boleh
    // langsung di-unmount oleh onClick (yang di browser nyata membatalkan submit).
    await user.click(tombolAnggota);

    expect(form.isConnected).toBe(true);
    expect(screen.getByRole("dialog")).toBeDefined();

    await waitFor(() => {
      expect(mockGantiPasienAktifAction).toHaveBeenCalledTimes(1);
    });

    const formData = mockGantiPasienAktifAction.mock.calls[0][0] as FormData;
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get("patientId")).toBe("p2");
    expect(formData.get("currentPath")).toBe("/pasien/riwayat");

    // Setelah action selesai, menu tertutup
    resolveAction?.();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});
