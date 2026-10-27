import { describe, it, expect, vi, beforeEach } from "vitest";

const mockSetCookie = vi.fn();
const mockRedirect = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    set: mockSetCookie,
    get: vi.fn(),
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}));

vi.mock("@/lib/auth", () => ({
  requirePasien: vi.fn().mockResolvedValue({
    user: { id: "user-pemilik-1" },
    profile: { id: "user-pemilik-1", role: "PASIEN" },
  }),
}));

const mockFindFirst = vi.fn();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    patient: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
    },
  },
}));

import { gantiPasienAktifAction } from "@/app/pasien/actions";

describe("Penjaga Keamanan & Navigasi Pemilih Pasien Aktif (13a)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("berhasil mengganti pasien aktif dan menetapkan cookie bila pasien adalah milik akun login dan aktif", async () => {
    mockFindFirst.mockResolvedValueOnce({ id: "pasien-anak-1" });

    const formData = new FormData();
    formData.set("patientId", "pasien-anak-1");
    formData.set("currentPath", "/pasien/janji");

    await expect(gantiPasienAktifAction(formData)).rejects.toThrow(
      "NEXT_REDIRECT:/pasien/janji",
    );

    expect(mockFindFirst).toHaveBeenCalledWith({
      where: {
        id: "pasien-anak-1",
        userId: "user-pemilik-1",
        aktif: true,
      },
      select: { id: true },
    });

    expect(mockSetCookie).toHaveBeenCalledWith(
      "pasien_aktif_id",
      "pasien-anak-1",
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it("menolak berganti dan tidak menetapkan cookie bila pasien milik akun lain", async () => {
    mockFindFirst.mockResolvedValueOnce(null); // bukan milik user-pemilik-1

    const formData = new FormData();
    formData.set("patientId", "pasien-orang-lain");
    formData.set("currentPath", "/pasien");

    await gantiPasienAktifAction(formData);

    expect(mockFindFirst).toHaveBeenCalledWith({
      where: {
        id: "pasien-orang-lain",
        userId: "user-pemilik-1",
        aktif: true,
      },
      select: { id: true },
    });

    expect(mockSetCookie).not.toHaveBeenCalled();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("menolak berganti dan tidak menetapkan cookie bila pasien berstatus nonaktif", async () => {
    mockFindFirst.mockResolvedValueOnce(null); // aktif: true tidak cocok

    const formData = new FormData();
    formData.set("patientId", "pasien-nonaktif");
    formData.set("currentPath", "/pasien");

    await gantiPasienAktifAction(formData);

    expect(mockFindFirst).toHaveBeenCalledWith({
      where: {
        id: "pasien-nonaktif",
        userId: "user-pemilik-1",
        aktif: true,
      },
      select: { id: true },
    });

    expect(mockSetCookie).not.toHaveBeenCalled();
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("mereset ID detail riwayat saat berganti pasien agar tidak mempertahankan data kunjungan pasien lama", async () => {
    mockFindFirst.mockResolvedValueOnce({ id: "pasien-ibu-2" });

    const formData = new FormData();
    formData.set("patientId", "pasien-ibu-2");
    formData.set("currentPath", "/pasien/riwayat/kunjungan-lama-12345");

    await expect(gantiPasienAktifAction(formData)).rejects.toThrow(
      "NEXT_REDIRECT:/pasien/riwayat",
    );

    expect(mockRedirect).toHaveBeenCalledWith("/pasien/riwayat");
  });

  it("mereset ID detail janji saat berganti pasien", async () => {
    mockFindFirst.mockResolvedValueOnce({ id: "pasien-anak-1" });

    const formData = new FormData();
    formData.set("patientId", "pasien-anak-1");
    formData.set("currentPath", "/pasien/janji/detail-janji-lama");

    await expect(gantiPasienAktifAction(formData)).rejects.toThrow(
      "NEXT_REDIRECT:/pasien/janji",
    );

    expect(mockRedirect).toHaveBeenCalledWith("/pasien/janji");
  });
});
