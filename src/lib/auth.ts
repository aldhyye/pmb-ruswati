/**
 * Helper akses – HANYA untuk server (Server Component, Server Action).
 * Peran dibaca dari tabel `profiles` lewat Prisma, BUKAN dari input klien.
 *
 * Seluruh pembacaan user dan profil dibungkus dengan React `cache()` (serta
 * deduplikasi per-giliran untuk lingkungan non-RSC/pengujian) agar dalam satu
 * permintaan HTTP yang sama (layout + page + requireX) panggilan ke Supabase
 * Auth (`getUser`) dan database (`profile.findUnique`) hanya terjadi sekali.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { Patient, Profile } from "@/generated/prisma/client";

type AuthUser = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof createClient>>["auth"]["getUser"]>>["data"]["user"]
>;

// Cache per-giliran (microtask chain) sebagai pendamping React.cache() saat berjalan
// di luar konteks RSC dispatcher (mis. di Vitest atau Server Action), otomatis bersih
// pada batas macrotask berikutnya atau pergantian kasus uji tanpa bocor lintas permintaan.
let turnScopeKey = "";
let turnUserPromise: Promise<AuthUser | null> | null = null;
const turnProfilePromises = new Map<string, Promise<Profile | null>>();
const turnDaftarPasienPromises = new Map<string, Promise<Patient[]>>();
let clearTimer: ReturnType<typeof setImmediate> | null = null;

function getActiveScopeKey(): string {
  const jestMatchers = (
    globalThis as Record<symbol, { state?: { currentTestName?: string } }>
  )[Symbol.for("$$jest-matchers-object")];
  return jestMatchers?.state?.currentTestName ?? "turn";
}

function resetTurnCache() {
  turnUserPromise = null;
  turnProfilePromises.clear();
  turnDaftarPasienPromises.clear();
}

function pastikanScopeGiliran() {
  const key = getActiveScopeKey();
  if (key !== turnScopeKey) {
    turnScopeKey = key;
    resetTurnCache();
  }
}

function jadwalkanBersihCacheGiliran() {
  if (clearTimer) {
    clearImmediate(clearTimer);
  }
  clearTimer = setImmediate(() => {
    resetTurnCache();
    clearTimer = null;
  });
}

// ---------- getCurrentUser ----------

const fetchCurrentUserCached = cache(async (): Promise<AuthUser | null> => {
  pastikanScopeGiliran();
  if (turnUserPromise) {
    jadwalkanBersihCacheGiliran();
    return turnUserPromise;
  }

  turnUserPromise = (async () => {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  })().finally(() => {
    jadwalkanBersihCacheGiliran();
  });

  return turnUserPromise;
});

/**
 * Kembalikan user Supabase Auth yang sedang login, atau null.
 * CATATAN: gunakan getUser() bukan getSession() agar validasi JWT dilakukan server-side.
 * Dibungkus React cache() agar hanya dipanggil sekali per permintaan.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  return await fetchCurrentUserCached();
}

// ---------- getCurrentProfile ----------

const fetchProfileByIdCached = cache(
  async (userId: string): Promise<Profile | null> => {
    pastikanScopeGiliran();
    const existing = turnProfilePromises.get(userId);
    if (existing) {
      jadwalkanBersihCacheGiliran();
      return existing;
    }

    const promise = prisma.profile
      .findUnique({
        where: { id: userId },
      })
      .finally(() => {
        jadwalkanBersihCacheGiliran();
      });

    turnProfilePromises.set(userId, promise);
    return promise;
  },
);

async function sinkronkanEmailProfilJikaBerubah(
  user: AuthUser,
  profile: Profile,
): Promise<Profile> {
  const authEmail = user.email?.trim();
  if (!authEmail || profile.email.toLowerCase() === authEmail.toLowerCase()) {
    return profile;
  }
  if (typeof prisma.profile?.update !== "function") {
    return profile;
  }
  try {
    const updated = await prisma.profile.update({
      where: { id: profile.id },
      data: { email: authEmail },
    });
    turnProfilePromises.set(profile.id, Promise.resolve(updated));
    return updated;
  } catch {
    return profile;
  }
}

/**
 * Kembalikan profil dari tabel `profiles`, atau null bila belum login.
 * Peran SELALU dibaca dari database – tidak mempercayai klaim dari klien.
 * Dibungkus React cache() agar hanya dibaca sekali per permintaan.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await fetchProfileByIdCached(user.id);
  if (!profile) return null;
  return await sinkronkanEmailProfilJikaBerubah(user, profile);
});

// ---------- requireUser ----------

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  return user;
}

// ---------- requireBidan ----------

export async function requireBidan() {
  const user = await requireUser();
  const profile = await fetchProfileByIdCached(user.id);
  if (!profile) redirect("/auth/keluar");
  if (profile.role !== "BIDAN") redirect("/pasien");
  const syncedProfile = await sinkronkanEmailProfilJikaBerubah(user, profile);
  return { user, profile: syncedProfile };
}

// ---------- requirePasien ----------

export async function requirePasien() {
  const user = await requireUser();
  const profile = await fetchProfileByIdCached(user.id);
  if (!profile) redirect("/auth/keluar");
  if (profile.role === "BIDAN") redirect("/bidan");
  const syncedProfile = await sinkronkanEmailProfilJikaBerubah(user, profile);
  return { user, profile: syncedProfile };
}

/**
 * Kompatibilitas mundur dengan nama requirePasienOwn.
 */
export const requirePasienOwn = requirePasien;

// ---------- Daftar Pasien Akun & requirePasienTertaut ----------

const fetchDaftarPasienAkunCached = cache(
  async (userId: string): Promise<Patient[]> => {
    pastikanScopeGiliran();
    const existing = turnDaftarPasienPromises.get(userId);
    if (existing) {
      jadwalkanBersihCacheGiliran();
      return existing;
    }

    const promise = prisma.patient
      .findMany({
        where: { userId, aktif: true },
        orderBy: { createdAt: "asc" },
      })
      .finally(() => {
        jadwalkanBersihCacheGiliran();
      });

    turnDaftarPasienPromises.set(userId, promise);
    return promise;
  },
);

/**
 * Ambil semua pasien aktif yang tertaut pada akun pengguna (anggota keluarga).
 * Dibungkus React cache() agar dipakai bersama antara PasienLayout dan halaman portal.
 */
export async function getDaftarPasienAkun(userId: string): Promise<Patient[]> {
  return await fetchDaftarPasienAkunCached(userId);
}

/**
 * Pastikan pengguna adalah PASIEN yang sudah tertaut ke data rekam medis Patient dan aktif.
 * Mengembalikan { user, profile, patient }.
 * - Bila ada cookie pasien_aktif_id yang valid dan aktif untuk akun ini -> gunakan pasien tersebut.
 * - Bila tidak ada -> fallback ke pasien pertama milik akun.
 * - Bila belum tertaut -> redirect ke /pasien (onboarding).
 * - Bila nonaktif -> redirect ke /pasien?status=nonaktif.
 */
export async function requirePasienTertaut(): Promise<{
  user: AuthUser;
  profile: Profile;
  patient: Patient;
}> {
  const { user, profile } = await requirePasien();

  let activeCookieId: string | undefined;
  try {
    const cookieStore = await cookies();
    activeCookieId = cookieStore.get("pasien_aktif_id")?.value;
  } catch {
    // Di luar konteks request HTTP atau lingkungan pengujian
  }

  // Bila daftar pasien aktif sudah dimuat pada permintaan ini (mis. oleh PasienLayout),
  // gunakan langsung dari cache tanpa kueri ulang ke database.
  const cachedListPromise = turnDaftarPasienPromises.get(user.id);
  if (cachedListPromise) {
    const activePatients = await cachedListPromise;
    if (activePatients.length > 0) {
      if (activeCookieId) {
        const matched = activePatients.find((p) => p.id === activeCookieId);
        if (matched) {
          return { user, profile, patient: matched };
        }
      }
      return { user, profile, patient: activePatients[0] };
    }
  }

  if (activeCookieId) {
    const cookiePatient = await prisma.patient.findFirst({
      where: {
        id: activeCookieId,
        userId: user.id,
        aktif: true,
      },
    });
    if (cookiePatient) {
      return { user, profile, patient: cookiePatient };
    }
  }

  const patient = await prisma.patient.findFirst({
    where: { userId: user.id },
  });

  if (!patient) {
    redirect("/pasien");
  }

  if (!patient.aktif) {
    redirect("/pasien?status=nonaktif");
  }

  return { user, profile, patient };
}
