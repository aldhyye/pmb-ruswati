import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetUser = vi.fn();
const mockUpdateUser = vi.fn();
const mockExchangeCodeForSession = vi.fn();
const mockVerifyOtp = vi.fn();
const mockProfileFindUnique = vi.fn();
const mockProfileUpdate = vi.fn();
const mockProfileUpdateMany = vi.fn();
const mockPatientFindUnique = vi.fn();
const mockPatientUpdate = vi.fn();

const callOrder: string[] = [];
const mockTxPatientFindUnique = vi.fn();
const mockTxProfileFindUnique = vi.fn();
const mockTxPatientUpdateMany = vi.fn();
const mockTxProfileDelete = vi.fn();
const mockTxExecuteRaw = vi.fn();
const mockMedicalRecordDelete = vi.fn();

const mockTx = {
  patient: {
    findUnique: (...args: unknown[]) => mockTxPatientFindUnique(...args),
    updateMany: (...args: unknown[]) => {
      callOrder.push("patient.updateMany");
      return mockTxPatientUpdateMany(...args);
    },
  },
  profile: {
    findUnique: (...args: unknown[]) => mockTxProfileFindUnique(...args),
    delete: (...args: unknown[]) => {
      callOrder.push("profile.delete");
      return mockTxProfileDelete(...args);
    },
  },
  medicalRecord: {
    delete: (...args: unknown[]) => mockMedicalRecordDelete(...args),
    deleteMany: (...args: unknown[]) => mockMedicalRecordDelete(...args),
  },
  $executeRaw: (...args: unknown[]) => {
    callOrder.push("$executeRaw:DELETE_auth_users");
    return mockTxExecuteRaw(...args);
  },
};

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      updateUser: mockUpdateUser,
      exchangeCodeForSession: mockExchangeCodeForSession,
      verifyOtp: mockVerifyOtp,
    },
  })),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) =>
      cb(mockTx),
    ),
    profile: {
      findUnique: (...args: unknown[]) => mockProfileFindUnique(...args),
      update: (...args: unknown[]) => mockProfileUpdate(...args),
      updateMany: (...args: unknown[]) => mockProfileUpdateMany(...args),
    },
    patient: {
      findUnique: (...args: unknown[]) => mockPatientFindUnique(...args),
      update: (...args: unknown[]) => mockPatientUpdate(...args),
    },
    medicalRecord: {
      delete: (...args: unknown[]) => mockMedicalRecordDelete(...args),
      deleteMany: (...args: unknown[]) => mockMedicalRecordDelete(...args),
    },
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: vi.fn() })),
  headers: vi.fn(async () => ({
    get: (name: string) =>
      name === "host" ? "pmb-ruswati.test" : name === "x-forwarded-proto" ? "https" : null,
  })),
}));

vi.mock("next/navigation", () => ({ redirect: (url: string) => mockRedirect(url) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { hapusAkunPasienAction, lepasTautanAkunAction } from "@/app/bidan/akun-pasien/actions";
import { gantiEmailPasienAction } from "@/app/pasien/profil/actions";
import { requireBidan, requirePasien } from "@/lib/auth";
import { PESAN_KONFIRMASI_GANTI_EMAIL } from "@/lib/auth-galat";
import { samarkanEmail } from "@/lib/format";
import { GET as callbackGET } from "@/app/auth/callback/route";

function flushTurnCache(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

function setLoginAs(id: string, email: string, role: "BIDAN" | "PASIEN") {
  mockGetUser.mockResolvedValue({ data: { user: { id, email } }, error: null });
  mockProfileFindUnique.mockResolvedValue({ id, email, role, createdAt: new Date() });
}

describe("Prompt 20 — Kelola Akun Portal Pasien", () => {
  beforeEach(async () => {
    await flushTurnCache();
    callOrder.length = 0;
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("1. Pasien tidak bisa memanggil aksi bidan (putus tautan / hapus akun login)", async () => {
    setLoginAs("user-pasien-1", "siti@contoh.com", "PASIEN");

    await expect(lepasTautanAkunAction("pat-1")).rejects.toThrow("NEXT_REDIRECT:/pasien");
    await expect(
      hapusAkunPasienAction({ patientId: "pat-1", konfirmasi: "HAPUS" }),
    ).rejects.toThrow("NEXT_REDIRECT:/pasien");

    expect(mockPatientUpdate).not.toHaveBeenCalled();
    expect(mockTxProfileDelete).not.toHaveBeenCalled();
    expect(mockTxExecuteRaw).not.toHaveBeenCalled();
  });

  it("2. Bidan tidak bisa menghapus akun berperan BIDAN atau akunnya sendiri", async () => {
    setLoginAs("bidan-utama", "bidan@contoh.com", "BIDAN");

    mockTxPatientFindUnique.mockResolvedValueOnce({ id: "pat-x", userId: "bidan-utama" });
    const resSendiri = await hapusAkunPasienAction({ patientId: "pat-x", konfirmasi: "HAPUS" });
    expect(resSendiri.success).toBe(false);
    expect(resSendiri.error).toContain("Bidan tidak dapat menghapus akunnya sendiri");
    expect(mockTxProfileDelete).not.toHaveBeenCalled();

    mockTxPatientFindUnique.mockResolvedValueOnce({ id: "pat-y", userId: "bidan-lain" });
    mockTxProfileFindUnique.mockResolvedValueOnce({ id: "bidan-lain", role: "BIDAN" });
    const resBidanLain = await hapusAkunPasienAction({ patientId: "pat-y", konfirmasi: "HAPUS" });
    expect(resBidanLain.success).toBe(false);
    expect(resBidanLain.error).toContain("Hanya akun dengan peran Pasien yang dapat dihapus");
    expect(mockTxProfileDelete).not.toHaveBeenCalled();
    expect(mockTxExecuteRaw).not.toHaveBeenCalled();
  });

  it("3. Hapus akun menurunkan userId dari patientId di server, urutan transaksi benar, tidak menyentuh MedicalRecord, dan rollback saat gagal", async () => {
    setLoginAs("bidan-1", "bidan@contoh.com", "BIDAN");

    mockTxPatientFindUnique.mockResolvedValue({ id: "pat-ibu", userId: "akun-pasien-target" });
    mockTxProfileFindUnique.mockResolvedValue({ id: "akun-pasien-target", role: "PASIEN" });
    mockTxPatientUpdateMany.mockResolvedValue({ count: 2 });
    mockTxProfileDelete.mockResolvedValue({ id: "akun-pasien-target" });
    mockTxExecuteRaw.mockResolvedValue(1);

    const res = await hapusAkunPasienAction({ patientId: "pat-ibu", konfirmasi: "HAPUS" });
    expect(res.success).toBe(true);
    expect(callOrder).toEqual([
      "patient.updateMany",
      "profile.delete",
      "$executeRaw:DELETE_auth_users",
    ]);
    expect(mockTxPatientUpdateMany).toHaveBeenCalledWith({
      where: { userId: "akun-pasien-target" },
      data: { userId: null },
    });
    expect(mockTxProfileDelete).toHaveBeenCalledWith({ where: { id: "akun-pasien-target" } });
    expect(mockMedicalRecordDelete).not.toHaveBeenCalled();

    mockTxExecuteRaw.mockResolvedValueOnce(0);
    const resGagal = await hapusAkunPasienAction({ patientId: "pat-ibu", konfirmasi: "HAPUS" });
    expect(resGagal.success).toBe(false);
    expect(resGagal.error).toContain("Gagal menghapus akun autentikasi pengguna");
  });

  it("4. Putus tautan hanya memengaruhi satu pasien yang dipilih", async () => {
    setLoginAs("bidan-1", "bidan@contoh.com", "BIDAN");
    mockPatientFindUnique.mockResolvedValue({ id: "pat-anak-1", userId: "akun-keluarga-1" });
    mockPatientUpdate.mockResolvedValue({ id: "pat-anak-1", userId: null });

    const res = await lepasTautanAkunAction("pat-anak-1");
    expect(res.success).toBe(true);
    expect(mockPatientUpdate).toHaveBeenCalledTimes(1);
    expect(mockPatientUpdate).toHaveBeenCalledWith({
      where: { id: "pat-anak-1" },
      data: { userId: null },
    });
    expect(mockTxPatientUpdateMany).not.toHaveBeenCalled();
  });

  it("5. Ganti email memakai sesi pengguna login dan mengembalikan pesan seragam baik email baru belum maupun sudah terdaftar", async () => {
    setLoginAs("pasien-1", "lama@contoh.com", "PASIEN");

    mockUpdateUser.mockResolvedValueOnce({ data: { user: {} }, error: null });
    const fd1 = new FormData();
    fd1.set("emailBaru", "baru@contoh.com");
    const resBelumTerdaftar = await gantiEmailPasienAction({}, fd1);

    mockUpdateUser.mockResolvedValueOnce({
      data: { user: null },
      error: {
        code: "email_exists",
        message: "A user with this email address has already been registered",
      },
    });
    const fd2 = new FormData();
    fd2.set("emailBaru", "terdaftar@contoh.com");
    const resSudahTerdaftar = await gantiEmailPasienAction({}, fd2);

    expect(resBelumTerdaftar).toEqual({
      success: true,
      message: PESAN_KONFIRMASI_GANTI_EMAIL,
    });
    expect(resSudahTerdaftar).toEqual(resBelumTerdaftar);
    expect(mockUpdateUser).toHaveBeenCalledWith(
      { email: "baru@contoh.com" },
      expect.objectContaining({
        emailRedirectTo: expect.stringContaining("/auth/callback?next="),
      }),
    );
  });

  it("6. Sesi lama dengan Profile terhapus ditolak ke /masuk, dan email tersinkron saat konfirmasi", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-terhapus", email: "hapus@contoh.com" } },
      error: null,
    });
    mockProfileFindUnique.mockResolvedValue(null);

    await expect(requirePasien()).rejects.toThrow("NEXT_REDIRECT:/auth/keluar");
    await expect(requireBidan()).rejects.toThrow("NEXT_REDIRECT:/auth/keluar");

    mockVerifyOtp.mockResolvedValueOnce({ error: null });
    mockGetUser.mockResolvedValueOnce({
      data: { user: { id: "pasien-1", email: "baru-terkonfirmasi@contoh.com" } },
      error: null,
    });
    mockProfileUpdateMany.mockResolvedValueOnce({ count: 1 });

    const reqCallback = new Request(
      "https://pmb-ruswati.test/auth/callback?token_hash=th_123&type=email_change&next=%2Fpasien%2Fprofil%3Fpesan%3Demail_diperbarui",
    );
    const resCallback = await callbackGET(reqCallback);
    expect(resCallback.status).toBe(307);
    expect(mockProfileUpdateMany).toHaveBeenCalledWith({
      where: { id: "pasien-1", NOT: { email: "baru-terkonfirmasi@contoh.com" } },
      data: { email: "baru-terkonfirmasi@contoh.com" },
    });
    expect(samarkanEmail("andi@gmail.com")).toBe("a***@gmail.com");
  });
});
