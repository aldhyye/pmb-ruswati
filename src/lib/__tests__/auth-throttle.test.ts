import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  MAKS_GAGAL_AKUN,
  MAKS_GAGAL_IP,
  DURASI_KUNCI_MS,
  buatKunciAkun,
  buatKunciIp,
  ekstrakIpKlien,
  apakahTerkunci,
  hitungStatusKegagalan,
  type ThrottleRecord,
} from "@/lib/auth-throttle";
import { PESAN_GALAT_AUTH } from "@/lib/auth-galat";
import {
  daftarSchema,
  aturUlangSandiSchema,
  masukSchema,
} from "@/lib/validation/auth";

const {
  throttleStore,
  loginThrottleDelegate,
  mockSupabase,
  mockHeaders,
  mockRedirect,
  mockProfileFindUnique,
} = vi.hoisted(() => {
  const throttleStore = new Map<string, ThrottleRecord>();
  const loginThrottleDelegate = {
    findMany: vi.fn(async ({ where }: { where: { kunci: { in: string[] } } }) =>
      where.kunci.in
        .map((k) => throttleStore.get(k))
        .filter((v): v is ThrottleRecord => Boolean(v)),
    ),
    findUnique: vi.fn(async ({ where }: { where: { kunci: string } }) =>
      throttleStore.get(where.kunci) ?? null,
    ),
    upsert: vi.fn(
      async ({
        where,
        create,
        update,
      }: {
        where: { kunci: string };
        create: ThrottleRecord;
        update: Omit<ThrottleRecord, "kunci">;
      }) => {
        const next: ThrottleRecord = throttleStore.has(where.kunci)
          ? { kunci: where.kunci, ...update }
          : { ...create };
        throttleStore.set(where.kunci, next);
        return next;
      },
    ),
    deleteMany: vi.fn(async ({ where }: { where: { kunci: string } }) => ({
      count: throttleStore.delete(where.kunci) ? 1 : 0,
    })),
  };

  return {
    throttleStore,
    loginThrottleDelegate,
    mockSupabase: {
      auth: {
        signInWithPassword: vi.fn(),
        getUser: vi.fn(),
        signOut: vi.fn(),
      },
    },
    mockHeaders: { get: vi.fn() },
    mockRedirect: vi.fn((url: string) => {
      throw new Error(`NEXT_REDIRECT:${url}`);
    }),
    mockProfileFindUnique: vi.fn(),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue(mockSupabase),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    profile: { findUnique: (...args: unknown[]) => mockProfileFindUnique(...args) },
    loginThrottle: loginThrottleDelegate,
    $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        loginThrottle: loginThrottleDelegate,
        $executeRaw: vi.fn().mockResolvedValue(1),
      }),
    ),
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(mockHeaders),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

import { masukAction } from "@/app/(auth)/masuk/actions";

function buatFormMasuk(email: string, password: string) {
  const fd = new FormData();
  fd.set("email", email);
  fd.set("password", password);
  return fd;
}

describe("Pembatasan Percobaan Masuk (auth-throttle) & Penguatan Kata Sandi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    throttleStore.clear();
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T10:00:00.000Z"));
    mockHeaders.get.mockImplementation((k: string) =>
      k === "x-forwarded-for" ? "203.0.113.10, 10.0.0.1" : null,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("Logika murni src/lib/auth-throttle.ts (tanpa DB)", () => {
    it("menghasilkan hash SHA-256 untuk email (lowercase) dan IP (prefiks 'ip:') tanpa menyimpan nilai asli", () => {
      const k1 = buatKunciAkun("Ibu.Siti@Contoh.COM ");
      expect(k1).toBe(buatKunciAkun("ibu.siti@contoh.com"));
      expect(k1).toMatch(/^[a-f0-9]{64}$/);
      expect(k1).not.toContain("siti");

      const ipKey = buatKunciIp("203.0.113.10");
      expect(ipKey).toMatch(/^ip:[a-f0-9]{64}$/);
      expect(ipKey).not.toContain("203.0.113.10");
      expect(ekstrakIpKlien("203.0.113.10, 10.0.0.1")).toBe("203.0.113.10");
      expect(ekstrakIpKlien(null)).toBeNull();
    });

    it("mengunci pada kegagalan ke-5 selama 15 menit dan membuka kembali setelah 15 menit", () => {
      const t0 = new Date("2026-12-06T10:00:00.000Z");
      let rec: ThrottleRecord | null = null;

      for (let i = 1; i <= MAKS_GAGAL_AKUN; i++) {
        const next = hitungStatusKegagalan(rec, MAKS_GAGAL_AKUN, t0);
        rec = { kunci: "k", ...next };
        expect(rec.gagal).toBe(i);
        expect(apakahTerkunci(rec, t0)).toBe(i === MAKS_GAGAL_AKUN);
      }

      // 14 menit 59 detik masih terkunci
      expect(apakahTerkunci(rec, new Date(t0.getTime() + DURASI_KUNCI_MS - 1000))).toBe(true);

      // Tepat 15 menit terbuka dan kegagalan baru memulai jendela baru (gagal = 1)
      const tTerbuka = new Date(t0.getTime() + DURASI_KUNCI_MS);
      expect(apakahTerkunci(rec, tTerbuka)).toBe(false);
      const resetWindow = hitungStatusKegagalan(rec, MAKS_GAGAL_AKUN, tTerbuka);
      expect(resetWindow.gagal).toBe(1);
      expect(resetWindow.terkunciHingga).toBeNull();
    });
  });

  describe("Integrasi masukAction dengan login_throttle", () => {
    it("mengunci akun setelah kegagalan ke-5, tetap terkunci 15 menit tanpa memanggil Supabase", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        error: { code: "invalid_credentials", message: "Invalid login credentials" },
      });

      for (let i = 0; i < MAKS_GAGAL_AKUN; i++) {
        const res = await masukAction({}, buatFormMasuk("pasien@contoh.com", "salah123"));
        expect(res.errors).toEqual([PESAN_GALAT_AUTH.KREDENSIAL_SALAH]);
      }
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(5);

      const semuaKunci = Array.from(throttleStore.keys());
      expect(semuaKunci.some((k) => k.includes("pasien@contoh.com"))).toBe(false);
      expect(semuaKunci.some((k) => k.includes("203.0.113.10"))).toBe(false);

      // Menit ke-10: tetap terkunci, Supabase tidak dipanggil
      vi.advanceTimersByTime(10 * 60 * 1000);
      const resKunci = await masukAction({}, buatFormMasuk("PASIEN@contoh.com", "benar123"));
      expect(resKunci.errors).toEqual([PESAN_GALAT_AUTH.RATE_LIMIT]);
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(5);

      // Lewat 15 menit: kunci berakhir dan Supabase kembali dipanggil
      vi.advanceTimersByTime(5 * 60 * 1000 + 1000);
      await masukAction({}, buatFormMasuk("pasien@contoh.com", "salah123"));
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(6);
    });

    it("berhasil masuk mereset hitungan kegagalan akun", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        error: { code: "invalid_credentials", message: "Invalid login credentials" },
      });

      for (let i = 0; i < 4; i++) {
        await masukAction({}, buatFormMasuk("siti@contoh.com", "salah123"));
      }

      mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
        data: { user: { id: "u-siti" } },
        error: null,
      });
      mockProfileFindUnique.mockResolvedValueOnce({ role: "PASIEN" });

      await expect(
        masukAction({}, buatFormMasuk("siti@contoh.com", "benar123")),
      ).rejects.toThrow("NEXT_REDIRECT:/pasien");

      expect(throttleStore.has(buatKunciAkun("siti@contoh.com"))).toBe(false);

      for (let i = 0; i < 4; i++) {
        const res = await masukAction({}, buatFormMasuk("siti@contoh.com", "salah123"));
        expect(res.errors).toEqual([PESAN_GALAT_AUTH.KREDENSIAL_SALAH]);
      }
      expect(throttleStore.get(buatKunciAkun("siti@contoh.com"))?.gagal).toBe(4);
    });

    it("pesan RATE_LIMIT sama untuk email tidak terdaftar setelah 5 kegagalan", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        error: { code: "user_not_found", message: "User not found" },
      });

      for (let i = 0; i < MAKS_GAGAL_AKUN; i++) {
        const res = await masukAction({}, buatFormMasuk("tidakada@contoh.com", "salah123"));
        expect(res.errors).toEqual([PESAN_GALAT_AUTH.KREDENSIAL_SALAH]);
      }

      const resKunci = await masukAction({}, buatFormMasuk("tidakada@contoh.com", "salah123"));
      expect(resKunci.errors).toEqual([PESAN_GALAT_AUTH.RATE_LIMIT]);
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(5);
    });

    it("kegagalan CAPTCHA dan galat jaringan TIDAK dihitung sebagai kegagalan throttle", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        error: { code: "captcha_failed", message: "captcha verification failed" },
      });

      for (let i = 0; i < 6; i++) {
        const res = await masukAction({}, buatFormMasuk("uji@contoh.com", "sandi123"));
        expect(res.errors).toEqual([PESAN_GALAT_AUTH.CAPTCHA_GAGAL]);
      }

      mockSupabase.auth.signInWithPassword.mockResolvedValueOnce({
        error: { code: "unexpected_failure", message: "Network timeout" },
      });
      const resNet = await masukAction({}, buatFormMasuk("uji@contoh.com", "sandi123"));
      expect(resNet.errors).toEqual([PESAN_GALAT_AUTH.UMUM]);
      expect(throttleStore.size).toBe(0);
    });

    it("mengunci berdasarkan IP setelah 20 kegagalan dalam 15 menit lintas akun", async () => {
      mockSupabase.auth.signInWithPassword.mockResolvedValue({
        error: { code: "invalid_credentials", message: "Invalid login credentials" },
      });

      for (let i = 0; i < MAKS_GAGAL_IP; i++) {
        await masukAction({}, buatFormMasuk(`akun${i}@contoh.com`, "salah123"));
      }
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(20);

      const resIp = await masukAction({}, buatFormMasuk("akunbaru@contoh.com", "benar123"));
      expect(resIp.errors).toEqual([PESAN_GALAT_AUTH.RATE_LIMIT]);
      expect(mockSupabase.auth.signInWithPassword).toHaveBeenCalledTimes(20);
    });
  });

  describe("Validasi aturan kata sandi baru (daftar & atur ulang sandi; masuk tidak diubah)", () => {
    it("daftarSchema dan aturUlangSandiSchema mewajibkan minimal 8 karakter dengan huruf dan angka", () => {
      expect(daftarSchema.safeParse({ nama: "Siti Aminah", email: "siti@contoh.com", password: "abcdefgh" }).success).toBe(false);
      expect(daftarSchema.safeParse({ nama: "Siti Aminah", email: "siti@contoh.com", password: "12345678" }).success).toBe(false);
      expect(aturUlangSandiSchema.safeParse({ password: "abc1234", konfirmasiPassword: "abc1234" }).success).toBe(false);
      expect(aturUlangSandiSchema.safeParse({ password: "sandibaru", konfirmasiPassword: "sandibaru" }).success).toBe(false);

      expect(daftarSchema.safeParse({ nama: "Siti Aminah", email: "siti@contoh.com", password: "rahasia1" }).success).toBe(true);
      expect(aturUlangSandiSchema.safeParse({ password: "sandiBaru9", konfirmasiPassword: "sandiBaru9" }).success).toBe(true);
    });

    it("masukSchema tetap menerima sandi akun lama tanpa syarat kombinasi huruf/angka", () => {
      expect(masukSchema.safeParse({ email: "lama@contoh.com", password: "sandilama" }).success).toBe(true);
    });
  });
});
