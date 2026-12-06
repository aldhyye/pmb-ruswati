// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  PenyusunObatDesktop,
  type PenyusunObatDesktopHandle,
} from "../penyusun-obat-desktop";
import { SheetObatMobile } from "../sheet-obat-mobile";
import type { ActiveMedicineOption } from "../types";

const mockMedicines: ActiveMedicineOption[] = [
  {
    id: "med-pct",
    nama: "Paracetamol 500mg",
    satuan: "tablet",
    stokTersedia: 50,
    batasMinimum: 10,
    kedaluwarsaTerdekat: "2027-12-31",
  },
];

describe("PenyusunObatDesktop & SheetObatMobile (Bug A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("mode tambah: tombol Batal muncul saat ada isian dan mengosongkan seluruh isian saat diklik", async () => {
    const user = userEvent.setup();
    const ref = React.createRef<PenyusunObatDesktopHandle>();

    render(
      <PenyusunObatDesktop
        ref={ref}
        activeMedicines={mockMedicines}
        existingItems={[]}
        editingIndex={null}
        editingItem={null}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />,
    );

    // Awalnya tidak ada tombol Batal
    expect(screen.queryByRole("button", { name: /^Batal$/i })).toBeNull();

    // Pilih obat
    const inputObat = screen.getByRole("combobox");
    await user.click(inputObat);
    const opsi = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    await user.click(opsi);

    // Tombol Batal sekarang muncul di mode tambah
    const btnBatal = screen.getByRole("button", { name: /^Batal$/i });
    expect(btnBatal).toBeDefined();

    // Klik Batal -> seluruh isian kembali kosong/default
    await user.click(btnBatal);

    expect((screen.getByRole("combobox") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/Satuan obat/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/Jumlah obat/i) as HTMLInputElement).value).toBe("1");
    expect(screen.queryByRole("button", { name: /^Batal$/i })).toBeNull();
    expect(ref.current?.validateCanProceed()).toBe(true);
  });

  it("mengosongkan kotak pencarian obat menghapus pilihan obat (selectedMed)", async () => {
    const user = userEvent.setup();
    const ref = React.createRef<PenyusunObatDesktopHandle>();

    render(
      <PenyusunObatDesktop
        ref={ref}
        activeMedicines={mockMedicines}
        existingItems={[]}
        editingIndex={null}
        editingItem={null}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />,
    );

    const inputObat = screen.getByRole("combobox") as HTMLInputElement;
    await user.click(inputObat);
    const opsi = await screen.findByRole("option", { name: /Paracetamol 500mg/i });
    await user.click(opsi);
    expect(screen.getByText(/Stok tersedia:/i)).toBeDefined();

    // Kosongkan kotak pencarian obat
    await user.clear(inputObat);

    expect(inputObat.value).toBe("");
    expect(screen.queryByText(/Stok tersedia:/i)).toBeNull();
    expect((screen.getByLabelText(/Satuan obat/i) as HTMLInputElement).value).toBe("");
    expect(ref.current?.validateCanProceed()).toBe(true);
  });

  it("input '09' tidak memunculkan kolom Kurangi stok dan dinormalisasi menjadi '9'", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();

    render(
      <PenyusunObatDesktop
        activeMedicines={mockMedicines}
        existingItems={[]}
        editingIndex={null}
        editingItem={null}
        onAdd={onAdd}
        onUpdate={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Paracetamol 500mg/i }));

    const inputJumlah = screen.getByLabelText(/Jumlah obat/i);
    fireEvent.change(inputJumlah, { target: { value: "09" } });

    expect(screen.queryByLabelText(/Kurangi stok/i)).toBeNull();

    await user.click(screen.getByRole("button", { name: /Tambah obat/i }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd.mock.calls[0][0].jumlah).toBe("9");
    expect(onAdd.mock.calls[0][0].jumlahKeluar).toBeUndefined();
  });

  it("jumlah kosong menampilkan 'Jumlah wajib diisi' dan tidak memunculkan kolom Kurangi stok", async () => {
    const user = userEvent.setup();

    render(
      <PenyusunObatDesktop
        activeMedicines={mockMedicines}
        existingItems={[]}
        editingIndex={null}
        editingItem={null}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Paracetamol 500mg/i }));

    const inputJumlah = screen.getByLabelText(/Jumlah obat/i);
    fireEvent.change(inputJumlah, { target: { value: "" } });

    expect(screen.queryByLabelText(/Kurangi stok/i)).toBeNull();
    expect(screen.getByText("Jumlah wajib diisi")).toBeDefined();
  });

  it("pesan 'Obat belum ditambahkan...' menampilkan tombol 'Kosongkan isian' yang berfungsi", async () => {
    const user = userEvent.setup();
    const ref = React.createRef<PenyusunObatDesktopHandle>();

    render(
      <PenyusunObatDesktop
        ref={ref}
        activeMedicines={mockMedicines}
        existingItems={[]}
        editingIndex={null}
        editingItem={null}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Paracetamol 500mg/i }));

    // Trigger validasi panel belum ditambahkan
    expect(ref.current?.validateCanProceed()).toBe(false);

    await waitFor(() => {
      expect(
        screen.getByText("Obat belum ditambahkan. Tekan 'Tambah obat' atau kosongkan isian."),
      ).toBeDefined();
    });

    const btnKosongkan = screen.getByRole("button", { name: /Kosongkan isian/i });
    await user.click(btnKosongkan);

    expect((screen.getByRole("combobox") as HTMLInputElement).value).toBe("");
    expect(
      screen.queryByText("Obat belum ditambahkan. Tekan 'Tambah obat' atau kosongkan isian."),
    ).toBeNull();
    expect(ref.current?.validateCanProceed()).toBe(true);
  });

  it("versi HP (SheetObatMobile): tombol Batal di mode tambah mengosongkan isian & jumlah kosong tampilkan pesan tanpa kolom manual", async () => {
    const user = userEvent.setup();

    render(
      <SheetObatMobile
        isOpen={true}
        editingIndex={null}
        initialItem={null}
        activeMedicines={mockMedicines}
        existingItems={[]}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /^Batal$/i })).toBeNull();

    // Pilih obat di sheet mobile
    const opsi = screen.getByRole("option", { name: /Paracetamol 500mg/i });
    await user.click(opsi);

    // Kosongkan jumlah -> pesan tampil, kolom manual tidak muncul
    const inputJumlah = screen.getByLabelText(/Jumlah obat/i);
    fireEvent.change(inputJumlah, { target: { value: "" } });
    expect(screen.queryByLabelText(/Kurangi stok/i)).toBeNull();
    expect(screen.getByText("Jumlah wajib diisi")).toBeDefined();

    // Klik Batal -> semua isian kembali bersih
    const btnBatal = screen.getByRole("button", { name: /^Batal$/i });
    await user.click(btnBatal);

    expect((screen.getByLabelText(/Jumlah obat/i) as HTMLInputElement).value).toBe("1");
    expect((screen.getByLabelText(/Satuan obat/i) as HTMLInputElement).value).toBe("");
    expect(screen.queryByRole("button", { name: /^Batal$/i })).toBeNull();
  });
});
