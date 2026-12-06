// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { TabelJanjiDesktop } from "../tabel-janji-desktop";
import { DaftarJanjiMobile } from "../daftar-janji-mobile";
import { NavigasiTanggalJadwal } from "../navigasi-tanggal-jadwal";
import { TabJanji } from "../tab-janji";
import { Step2PilihTanggal } from "@/app/pasien/janji/_components/step2-pilih-tanggal";
import type { JanjiItem, JadwalJanjiResult } from "@/lib/queries/jadwal";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const dummyItems: JanjiItem[] = [
  {
    id: "janji-long",
    patientId: "pat-1",
    jenis: "ANC",
    tanggal: new Date("2026-10-28T00:00:00.000Z"),
    keluhan:
      "Pasien mengeluhkan pusing hebat dan mual sejak 4 hari terakhir di pagi hari disertai nyeri pinggang bawah yang menjalar ke paha kiri.",
    status: "MENUNGGU",
    alasanTolak: null,
    createdAt: new Date("2026-10-27T15:32:00.000Z"),
    urutanTunggu: 1,
    patient: {
      id: "pat-1",
      nama: "Raden Roro Siti Aisyah Nurul Hidayah Kusumaningrum Binti H. Djojodiningrat",
      rmSeq: 42,
      telepon: "081234567890",
    },
  },
  {
    id: "janji-confirmed",
    patientId: "pat-2",
    jenis: "KB",
    tanggal: new Date("2026-10-28T00:00:00.000Z"),
    keluhan: "Suntik KB 3 bulan rutin",
    status: "DIKONFIRMASI",
    alasanTolak: null,
    createdAt: new Date("2026-10-27T16:00:00.000Z"),
    patient: {
      id: "pat-2",
      nama: "Dewi Lestari",
      rmSeq: 15,
      telepon: "089876543210",
    },
  },
];

const dummyJadwalResult: JadwalJanjiResult = {
  items: dummyItems,
  total: 2,
  page: 1,
  totalPages: 1,
  ringkasan: {
    tanggal: "2026-10-28",
    kuotaHarian: 10,
    terkonfirmasi: 1,
    menunggu: 1,
    isLampau: false,
    isTutup: false,
    alasanTutup: null,
    isLiburMingguan: false,
    anc: 1,
    imunisasi: 0,
    kb: 1,
    umum: 0,
  },
};

describe("Verifikasi Komponen Jadwal Bidan", () => {
  beforeEach(() => {
    cleanup();
  });

  describe("TabelJanjiDesktop (Lebar Layar >= 768px)", () => {
    it("merender tabel dengan table-fixed, kolom eksplisit, dan teks panjang ter-truncate", () => {
      render(
        <TabelJanjiDesktop
          items={dummyItems}
          tanggal="2026-10-28"
          onKonfirmasi={vi.fn()}
          onSelesai={vi.fn()}
          onOpenDialog={vi.fn()}
        />,
      );

      // Pastikan ada class table-fixed
      const table = screen.getByRole("table");
      expect(table.className).toContain("table-fixed");

      // Pasien dengan nama panjang memiliki title lengkap dan class truncate
      const namaPanjangLink = screen.getByTitle(
        "Raden Roro Siti Aisyah Nurul Hidayah Kusumaningrum Binti H. Djojodiningrat",
      );
      expect(namaPanjangLink).toBeDefined();
      expect(namaPanjangLink.className).toContain("truncate");

      // Keluhan panjang memiliki title lengkap dan class truncate
      const keluhanEl = screen.getByTitle(
        "Pasien mengeluhkan pusing hebat dan mual sejak 4 hari terakhir di pagi hari disertai nyeri pinggang bawah yang menjalar ke paha kiri.",
      );
      expect(keluhanEl).toBeDefined();
      expect(keluhanEl.className).toContain("truncate");

      // Kolom Aksi hanya memiliki SATU tombol utama per baris + Menu ⋯
      // Status MENUNGGU: Tombol "Konfirmasi"
      expect(screen.getByRole("button", { name: "Konfirmasi" })).toBeDefined();

      // Status DIKONFIRMASI: Tautan "Catat kunjungan"
      expect(screen.getByRole("link", { name: "Catat kunjungan" })).toBeDefined();

      // Menu aksi ⋯ tombol harus ada untuk tiap baris
      const menuButtons = screen.getAllByLabelText(/Menu aksi lainnya untuk/);
      expect(menuButtons.length).toBe(2);
    });
  });

  describe("DaftarJanjiMobile (Lebar Layar < 768px)", () => {
    it("merender kartu bertumpuk rapi dengan nama, status, keluhan, dan tombol aksi", () => {
      render(
        <DaftarJanjiMobile
          items={dummyItems}
          tanggal="2026-10-28"
          onKonfirmasi={vi.fn()}
          onSelesai={vi.fn()}
          onOpenDialog={vi.fn()}
        />,
      );

      expect(
        screen.getByText(
          "Raden Roro Siti Aisyah Nurul Hidayah Kusumaningrum Binti H. Djojodiningrat",
        ),
      ).toBeDefined();
      expect(screen.getByText("Dewi Lestari")).toBeDefined();

      // Tombol aksi di mobile
      expect(screen.getByRole("button", { name: "Konfirmasi" })).toBeDefined();
      expect(screen.getByRole("link", { name: "Catat kunjungan" })).toBeDefined();
    });
  });

  describe("NavigasiTanggalJadwal (~48px)", () => {
    it("merender baris navigasi ringkas dengan panah, nama hari, dan lompat tanggal", () => {
      render(<NavigasiTanggalJadwal tanggal="2026-10-28" />);

      expect(screen.getByLabelText("Hari sebelumnya")).toBeDefined();
      expect(screen.getByLabelText("Hari berikutnya")).toBeDefined();
      expect(screen.getByText("Rabu, 28 Oktober 2026")).toBeDefined();
      expect(screen.getByLabelText("Lompat ke tanggal spesifik")).toBeDefined();
    });
  });

  describe("TabJanji", () => {
    it("merender ringkasan satu baris dan filter dropdown kompak", () => {
      const { container } = render(
        <TabJanji
          data={dummyJadwalResult}
          tanggal="2026-10-28"
          currentStatus="semua"
          currentJenis="semua"
        />,
      );

      // Cek ringkasan kuota dan layanan ("Terkonfirmasi X dari N · Menunggu Y")
      expect(container.textContent).toContain("Terkonfirmasi 1 dari 10");
      expect(container.textContent).toContain("Menunggu 1");
      expect(screen.getAllByText(/Urutan tunggu #1/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/ANC 1/)).toBeDefined();
      expect(screen.getByText(/KB 1/)).toBeDefined();

      // Cek filter select kompak
      const statusSelect = screen.getByLabelText("Filter status janji");
      expect(statusSelect).toBeDefined();
      expect((statusSelect as HTMLSelectElement).value).toBe("semua");

      const jenisSelect = screen.getByLabelText("Filter jenis layanan");
      expect(jenisSelect).toBeDefined();
      expect((jenisSelect as HTMLSelectElement).value).toBe("semua");
    });
  });

  describe("Verifikasi Khusus Tiga Lebar Layar (375px, 768px, 1280px)", () => {
    it("pada lebar 375px (mobile): menyajikan kartu bertumpuk tanpa tabel yang terpotong", () => {
      Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 375 });
      const { container } = render(
        <TabJanji
          data={dummyJadwalResult}
          tanggal="2026-10-28"
          currentStatus="semua"
          currentJenis="semua"
        />,
      );

      // Mobile list terlihat (md:hidden), desktop table disembunyikan di mobile (hidden md:block)
      const mobileList = container.querySelector(".md\\:hidden");
      expect(mobileList).not.toBeNull();

      // Setiap kartu mobile memiliki tombol aksi dengan flex-1 untuk area sentuh yang nyaman
      const konfirmasiBtn = mobileList?.querySelector("button");
      expect(konfirmasiBtn).not.toBeNull();
      expect(konfirmasiBtn?.textContent).toContain("Konfirmasi");
      expect(konfirmasiBtn?.className).toContain("flex-1");
    });

    it("pada lebar 768px (tablet): tabel desktop table-fixed dengan kolom terpisah tanpa tumpang tindih", () => {
      Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 768 });
      const { container } = render(
        <TabJanji
          data={dummyJadwalResult}
          tanggal="2026-10-28"
          currentStatus="semua"
          currentJenis="semua"
        />,
      );

      const table = container.querySelector("table");
      expect(table).not.toBeNull();
      expect(table?.className).toContain("table-fixed");

      // Kolom Aksi memiliki lebar tetap w-44 dan colgroup eksplisit
      const colGroup = table?.querySelector("colgroup");
      expect(colGroup).not.toBeNull();
      const cols = colGroup?.querySelectorAll("col");
      expect(cols?.length).toBe(5);
      expect(cols?.[0].className).toContain("w-48"); // Pasien
      expect(cols?.[1].className).toContain("w-28"); // Jenis
      expect(cols?.[3].className).toContain("w-36"); // Status
      expect(cols?.[4].className).toContain("w-44"); // Aksi
    });

    it("pada lebar 1280px (desktop): baris ringkasan dan filter kompak sejajar horizontal", () => {
      Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1280 });
      const { container } = render(
        <TabJanji
          data={dummyJadwalResult}
          tanggal="2026-10-28"
          currentStatus="semua"
          currentJenis="semua"
        />,
      );

      const barisRingkasan = container.querySelector(".md\\:flex-row");
      expect(barisRingkasan).not.toBeNull();
      expect(barisRingkasan?.className).toContain("md:items-center");
      expect(barisRingkasan?.className).toContain("md:justify-between");
    });

    it("pada tanggal lampau, tombol 'Catat kunjungan' tidak ditampilkan", () => {
      render(
        <TabelJanjiDesktop
          items={dummyItems}
          tanggal="2026-10-20"
          isLampau={true}
          onKonfirmasi={vi.fn()}
          onSelesai={vi.fn()}
          onOpenDialog={vi.fn()}
        />,
      );

      expect(screen.queryByRole("link", { name: "Catat kunjungan" })).toBeNull();
    });

    it("Step2PilihTanggal menampilkan 'Daftar tunggu tersedia' selama slot tunggu masih ada", () => {
      render(
        <Step2PilihTanggal
          jenis="UMUM"
          ketersediaan={[
            {
              tanggal: "2026-10-28",
              buka: true,
              daftarTunggu: true,
              sisa: 0,
              sisaDaftarTunggu: 2,
              kuota: 3,
              terkonfirmasi: 1,
              menunggu: 3,
            },
          ]}
          selectedTanggal=""
          keluhan=""
          isPending={false}
          onSelectTanggal={vi.fn()}
          onChangeKeluhan={vi.fn()}
          onUbahJenis={vi.fn()}
        />,
      );

      const btn = screen.getByRole("button", { name: /Daftar tunggu tersedia/i });
      expect(btn).toBeDefined();
      expect((btn as HTMLButtonElement).disabled).toBe(false);
    });
  });
});
