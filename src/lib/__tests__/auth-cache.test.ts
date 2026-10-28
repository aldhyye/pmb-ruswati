import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockProfileFindUnique = vi.fn();
const mockPatientFindMany = vi.fn();
const mockPatientFindFirst = vi.fn();
const mockCookieGet = vi.fn();
const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: {
      findUnique: (...args: unknown[]) => mockProfileFindUnique(...args),
    },
    patient: {
      findMany: (...args: unknown[]) => mockPatientFindMany(...args),
      findFirst: (...args: unknown[]) => mockPatientFindFirst(...args),
    },
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockCookieGet,
  })),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

import {
  getCurrentProfile,
  getCurrentUser,
  getDaftarPasienAkun,
  requireBidan,
  requirePasien,
  requirePasienTertaut,
} from "../auth";

function flushTurnCache(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("Deduplikasi auth dan profil per permintaan (auth.ts)", () => {
  beforeEach(async () => {
    await flushTurnCache();
    vi.clearAllMocks();
  });

  it("hanya memanggil supabase.auth.getUser dan prisma.profile.findUnique sekali saat dipanggil berulang oleh layout + page bidan", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-bidan-1", email: "bidan@example.com" } },
      error: null,
    });
    mockProfileFindUnique.mockResolvedValue({
      id: "user-bidan-1",
      email: "bidan@example.com",
      role: "BIDAN",
      createdAt: new Date(),
    });

    const [fromLayout, fromPage, profileDirect, userDirect] = await Promise.all([
      requireBidan(),
      requireBidan(),
      getCurrentProfile(),
      getCurrentUser(),
    ]);

    expect(fromLayout.profile.role).toBe("BIDAN");
    expect(fromPage.user.id).toBe("user-bidan-1");
    expect(profileDirect?.email).toBe("bidan@example.com");
    expect(userDirect?.id).toBe("user-bidan-1");

    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(mockProfileFindUnique).toHaveBeenCalledTimes(1);
  });

  it("membagi hasil getDaftarPasienAkun antara PasienLayout dan requirePasienTertaut dalam satu request tanpa kueri ulang", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-pasien-1", email: "siti@example.com" } },
      error: null,
    });
    mockProfileFindUnique.mockResolvedValue({
      id: "user-pasien-1",
      email: "siti@example.com",
      role: "PASIEN",
      createdAt: new Date(),
    });
    mockCookieGet.mockReturnValue({ value: "pasien-anak-2" });
    mockPatientFindMany.mockResolvedValue([
      { id: "pasien-ibu-1", userId: "user-pasien-1", nama: "Siti", aktif: true },
      { id: "pasien-anak-2", userId: "user-pasien-1", nama: "Budi", aktif: true },
    ]);

    const layoutAuth = await requirePasien();
    const daftarKeluarga = await getDaftarPasienAkun(layoutAuth.user.id);
    const halamanTertaut = await requirePasienTertaut();

    expect(daftarKeluarga).toHaveLength(2);
    expect(halamanTertaut.patient.id).toBe("pasien-anak-2");
    expect(mockGetUser).toHaveBeenCalledTimes(1);
    expect(mockProfileFindUnique).toHaveBeenCalledTimes(1);
    expect(mockPatientFindMany).toHaveBeenCalledTimes(1);
    expect(mockPatientFindFirst).not.toHaveBeenCalled();
  });

  it("tetap menolak peran yang salah pada requireBidan dan requirePasien", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-pasien-9", email: "pasien@example.com" } },
      error: null,
    });
    mockProfileFindUnique.mockResolvedValue({
      id: "user-pasien-9",
      email: "pasien@example.com",
      role: "PASIEN",
      createdAt: new Date(),
    });

    await expect(requireBidan()).rejects.toThrow("NEXT_REDIRECT:/pasien");

    await flushTurnCache();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-bidan-9", email: "bidan@example.com" } },
      error: null,
    });
    mockProfileFindUnique.mockResolvedValue({
      id: "user-bidan-9",
      email: "bidan@example.com",
      role: "BIDAN",
      createdAt: new Date(),
    });

    await expect(requirePasien()).rejects.toThrow("NEXT_REDIRECT:/bidan");
  });

  it("tetap menolak pengguna yang belum login menuju /masuk", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: null },
      error: null,
    });

    await expect(requireBidan()).rejects.toThrow("NEXT_REDIRECT:/masuk");
    expect(mockProfileFindUnique).not.toHaveBeenCalled();
  });
});
