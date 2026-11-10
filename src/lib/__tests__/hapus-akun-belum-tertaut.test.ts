/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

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
let consoleSpy: any;
let warnSpy: any;
const callOrder: string[] = [];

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
  consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  callOrder.length = 0;
  mockCurrentUser = {
    id: "bidan-1",
    email: "bidan@pmb.local",
    role: "BIDAN",
  };
  mockTx = {
    profile: {
      findUnique: vi.fn(),
      delete: vi.fn(async () => {
        callOrder.push("profile.delete");
        return { id: "target-1" };
      }),
    },
    patient: {
      count: vi.fn().mockResolvedValue(0),
    },
    $executeRaw: vi.fn(async () => {
      callOrder.push("$executeRaw");
      return 1;
    }),
  };
});

afterEach(() => {
  consoleSpy?.mockRestore();
  warnSpy?.mockRestore();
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

  it("6. Akun yatim berhasil dibersihkan (deletedAuthRows === 0 tetap sukses, profile terhapus, dan console.warn berisi 'akun yatim dibersihkan')", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "orphan-1",
      email: "orphan@email.local",
      role: "PASIEN",
      patients: [],
    });
    mockTx.$executeRaw.mockResolvedValue(0);

    const res = await hapusAkunBelumTertautAction("orphan-1");
    expect(res.success).toBe(true);
    expect(res.message).toContain("orphan@email.local");
    expect(mockTx.profile.delete).toHaveBeenCalledWith({
      where: { id: "orphan-1" },
    });
    expect(warnSpy).toHaveBeenCalledWith("akun yatim dibersihkan");

    // Pastikan log warn tidak memuat data pribadi atau email
    const allWarnCalls = warnSpy.mock.calls
      .map((c: any[]) => c.join(" "))
      .join("\n");
    expect(allWarnCalls).not.toContain("orphan@email.local");

    // Kueri inti juga berhasil mengembalikan nama email tanpa melempar galat
    const kueriRes = await hapusAkunBelumTertaut("orphan-1", "bidan-1");
    expect(kueriRes.success).toBe(true);
    expect(kueriRes.emailDihapus).toBe("orphan@email.local");
  });

  it("7. Galat database sungguhan saat eksekusi SQL auth tetap rollback", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "error-db-1",
      email: "err@email.local",
      role: "PASIEN",
      patients: [],
    });
    mockTx.$executeRaw.mockRejectedValue(new Error("Connection refused"));

    const res = await hapusAkunBelumTertautAction("error-db-1");
    expect(res.success).toBe(false);
    expect(res.error).toBeTruthy();

    await expect(hapusAkunBelumTertaut("error-db-1", "bidan-1")).rejects.toThrow();
  });

  it("8. Urutan eksekusi satu jalur sesuai alur lama (profile.delete lalu raw SQL auth delete)", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "target-unlinked-order",
      email: "alur-lama@email.local",
      role: "PASIEN",
      patients: [],
    });

    const res = await hapusAkunBelumTertautAction("target-unlinked-order");
    expect(res.success).toBe(true);
    expect(callOrder).toEqual(["profile.delete", "$executeRaw"]);
  });

  it("9. Logging error di sisi server mencatat kode dan pesan tanpa mengekspos PII atau kredensial", async () => {
    mockTx.profile.findUnique.mockResolvedValue({
      id: "sensitive-user-id",
      email: "rahasia-pasien@email.local",
      role: "PASIEN",
      patients: [],
    });
    mockTx.$executeRaw.mockRejectedValueOnce(new Error("Database write failure"));

    await hapusAkunBelumTertautAction("sensitive-user-id");

    expect(consoleSpy).toHaveBeenCalled();
    const allLogCalls = consoleSpy.mock.calls
      .map((c: any[]) => c.join(" "))
      .join("\n");

    expect(allLogCalls).toContain("[HAPUS_AKUN_BELUM_TERTAUT] Gagal:");
    expect(allLogCalls).toContain("Database write failure");
    expect(allLogCalls).not.toContain("rahasia-pasien@email.local");
    expect(allLogCalls).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});
