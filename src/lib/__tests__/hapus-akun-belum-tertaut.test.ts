/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

let mockCurrentUser: { id: string; email: string; role: "BIDAN" | "PASIEN" } | null = {
  id: "bidan-1",
  email: "bidan@pmb.local",
  role: "BIDAN",
};

vi.mock("@/lib/auth", () => ({
  requireBidan: vi.fn(async () => {
    if (!mockCurrentUser || mockCurrentUser.role !== "BIDAN") {
      throw new Error("NEXT_REDIRECT:/masuk");
    }
    return {
      user: { id: mockCurrentUser.id, email: mockCurrentUser.email },
      profile: { id: mockCurrentUser.id, role: mockCurrentUser.role },
    };
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

let mockTx: any;

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (cb: (tx: any) => Promise<unknown>) => cb(mockTx)),
    profile: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    patient: {
      count: vi.fn(),
    },
    $executeRaw: vi.fn(),
  },
}));

import { hapusAkunBelumTertautAction } from "@/app/bidan/akun-pasien/actions";
import { hapusAkunBelumTertaut } from "@/lib/queries/hapus-akun";

beforeEach(() => {
  vi.clearAllMocks();
  mockCurrentUser = {
    id: "bidan-1",
    email: "bidan@pmb.local",
    role: "BIDAN",
  };
  mockTx = {
    profile: {
      findUnique: vi.fn(),
      delete: vi.fn().mockResolvedValue({ id: "target-1" }),
    },
    patient: {
      count: vi.fn().mockResolvedValue(0),
    },
    $executeRaw: vi.fn().mockResolvedValue(1),
  };
});

describe("Hapus Akun Belum Tertaut (Bidan)", () => {
  it("1. Bidan berhasil menghapus akun pasien yang belum tertaut", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "pasien-unlinked-1",
      email: "typo@email.local",
      role: "PASIEN",
      patients: [],
    });

    const res = await hapusAkunBelumTertautAction("pasien-unlinked-1");

    expect(res.success).toBe(true);
    expect(res.message).toContain("typo@email.local");
    expect(mockTx.profile.delete).toHaveBeenCalledWith({
      where: { id: "pasien-unlinked-1" },
    });
    expect(mockTx.$executeRaw).toHaveBeenCalled();
  });

  it("2. Percobaan menghapus akun yang SUDAH tertaut ke data pasien ditolak", async () => {
    // Kasus A: profile.patients memiliki relasi
    mockTx.profile.findUnique.mockResolvedValue({
      id: "pasien-linked-1",
      email: "tertaut@email.local",
      role: "PASIEN",
      patients: [{ id: "pat-1" }],
    });

    const res = await hapusAkunBelumTertautAction("pasien-linked-1");
    expect(res.success).toBe(false);
    expect(res.error).toContain("sudah ditautkan ke data pasien");
    expect(mockTx.profile.delete).not.toHaveBeenCalled();

    // Kasus B: race condition di mana patient.count > 0
    mockTx.profile.findUnique.mockResolvedValue({
      id: "pasien-linked-2",
      email: "race@email.local",
      role: "PASIEN",
      patients: [],
    });
    mockTx.patient.count.mockResolvedValue(1);

    const resRace = await hapusAkunBelumTertautAction("pasien-linked-2");
    expect(resRace.success).toBe(false);
    expect(resRace.error).toContain("sudah ditautkan ke data pasien");
    expect(mockTx.profile.delete).not.toHaveBeenCalled();
  });

  it("3. Percobaan menghapus akun berstatus BIDAN ditolak", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "bidan-lain",
      email: "bidan2@pmb.local",
      role: "BIDAN",
      patients: [],
    });

    const res = await hapusAkunBelumTertautAction("bidan-lain");
    expect(res.success).toBe(false);
    expect(res.error).toContain("Hanya akun dengan peran Pasien yang dapat dihapus");
    expect(mockTx.profile.delete).not.toHaveBeenCalled();
    expect(mockTx.$executeRaw).not.toHaveBeenCalled();
  });

  it("4. Percobaan menghapus akun sendiri ditolak", async () => {
    const res = await hapusAkunBelumTertautAction("bidan-1");
    expect(res.success).toBe(false);
    expect(res.error).toContain("Bidan tidak dapat menghapus akunnya sendiri");
    expect(mockTx.profile.findUnique).not.toHaveBeenCalled();
    expect(mockTx.profile.delete).not.toHaveBeenCalled();

    // Cek juga pada fungsi kueri inti
    await expect(hapusAkunBelumTertaut("bidan-1", "bidan-1")).rejects.toThrow(
      "Bidan tidak dapat menghapus akunnya sendiri",
    );
  });

  it("5. Non-bidan atau tanpa login ditolak", async () => {
    mockCurrentUser = {
      id: "pasien-1",
      email: "pasien@contoh.com",
      role: "PASIEN",
    };

    await expect(hapusAkunBelumTertautAction("target-id")).rejects.toThrow(
      "NEXT_REDIRECT:/masuk",
    );

    mockCurrentUser = null;
    await expect(hapusAkunBelumTertautAction("target-id")).rejects.toThrow(
      "NEXT_REDIRECT:/masuk",
    );
  });
});

