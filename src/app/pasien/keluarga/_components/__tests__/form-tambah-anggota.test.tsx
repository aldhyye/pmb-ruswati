// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormTambahAnggota } from "../form-tambah-anggota";
import { DaftarKeluargaView } from "../daftar-keluarga-view";

vi.mock("../../actions", () => ({
  tambahAnggotaKeluargaAction: vi.fn().mockResolvedValue({}),
}));

vi.mock("@/app/pasien/actions", () => ({
  gantiPasienAktifAction: vi.fn().mockResolvedValue({ success: true }),
}));

describe("FormTambahAnggota & DaftarKeluargaView Guard Test", () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    vi.clearAllMocks();
    user = userEvent.setup();
  });

  afterEach(() => {
    cleanup();
  });

  it("memanggil onBatal saat tombol Tutup atau Batal diklik", async () => {
    const handleBatal = vi.fn();
    render(<FormTambahAnggota onBatal={handleBatal} defaultAlamat="Jl. Mawar No. 10" />);

    // Tombol Batal di bagian bawah formulir
    const tombolBatal = screen.getByRole("button", { name: "Batal" });
    await user.click(tombolBatal);
    expect(handleBatal).toHaveBeenCalledTimes(1);

    // Tombol Tutup (X) di header formulir
    const tombolTutup = screen.getByRole("button", { name: "Tutup formulir" });
    await user.click(tombolTutup);
    expect(handleBatal).toHaveBeenCalledTimes(2);
  });

  it("menampilkan isian Nama Orang Tua ketika tanggal lahir balita (< 5 tahun)", async () => {
    render(<FormTambahAnggota onBatal={vi.fn()} />);

    // Sebelum diisi, nama orang tua tidak tampil
    expect(screen.queryByLabelText(/Nama Orang Tua \/ Wali/i)).toBeNull();

    // Isi tanggal lahir balita (misal 2 tahun lalu dari 2026: 2024-05-10)
    const tglLahirInput = screen.getByLabelText(/Tanggal Lahir/i);
    await user.type(tglLahirInput, "2024-05-10");

    // Sekarang isian nama orang tua harus tampil
    expect(screen.getByLabelText(/Nama Orang Tua \/ Wali/i)).toBeDefined();
  });

  it("DaftarKeluargaView membuka dan menutup FormTambahAnggota dengan aman tanpa galat setState in render", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const mockPatients = [
      {
        id: "p-1",
        nama: "Ibu Siti",
        tanggalLahir: new Date("1995-01-01"),
        jenisKelamin: "PEREMPUAN",
        alamat: "Jl. Mawar",
        telepon: "081234567890",
        namaOrangTua: null,
        aktif: true,
      },
    ];

    render(
      <DaftarKeluargaView
        patients={mockPatients}
        activePatientId="p-1"
      />,
    );

    // Klik tombol "Tambah Anggota"
    const btnTambah = screen.getByRole("button", { name: /Tambah Anggota/i });
    await user.click(btnTambah);

    // Form tampil
    expect(screen.getByRole("heading", { name: "Tambah Anggota Keluarga" })).toBeDefined();

    // Klik Batal
    const btnBatal = screen.getByRole("button", { name: "Batal" });
    await user.click(btnBatal);

    // Form tertutup kembali
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Tambah Anggota Keluarga" })).toBeNull();
    });

    // Pastikan tidak ada console.error "Cannot update a component while rendering a different component"
    expect(consoleErrorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining("Cannot update a component"),
      expect.anything(),
    );

    consoleErrorSpy.mockRestore();
  });
});
