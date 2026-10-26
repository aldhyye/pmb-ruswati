/**
 * Helper akses – HANYA untuk server (Server Component, Server Action).
 * Peran dibaca dari tabel `profiles` lewat Prisma, BUKAN dari input klien.
 */
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { Patient, Profile } from "@/generated/prisma/client";

// ---------- getCurrentUser ----------

/**
 * Kembalikan user Supabase Auth yang sedang login, atau null.
 * CATATAN: gunakan getUser() bukan getSession() agar validasi JWT dilakukan server-side.
 */
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

// ---------- getCurrentProfile ----------

/**
 * Kembalikan profil dari tabel `profiles`, atau null bila belum login.
 * Peran SELALU dibaca dari database – tidak mempercayai klaim dari klien.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  return profile;
}

// ---------- requireUser ----------

/**
 * Pastikan ada pengguna yang login.
 * Lempar redirect ke /masuk bila tidak ada.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  return user;
}

// ---------- requireBidan ----------

/**
 * Pastikan pengguna yang login memiliki peran BIDAN.
 * Redirect ke /masuk bila belum login, ke /pasien bila bukan BIDAN.
 */
export async function requireBidan() {
  const user = await requireUser();
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  if (!profile || profile.role !== "BIDAN") {
    redirect("/pasien");
  }
  return { user, profile };
}

// ---------- requirePasien ----------

/**
 * Pastikan pengguna yang login adalah PASIEN.
 * Redirect ke /masuk bila belum login, ke /bidan bila BIDAN.
 * Mengembalikan { user, profile } – gunakan user.id untuk memfilter data.
 */
export async function requirePasien() {
  const user = await requireUser();
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
  });
  if (!profile) redirect("/masuk");
  if (profile.role === "BIDAN") redirect("/bidan");
  return { user, profile };
}

/**
 * Kompatibilitas mundur dengan nama requirePasienOwn.
 */
export const requirePasienOwn = requirePasien;

// ---------- requirePasienTertaut ----------

import { cookies } from "next/headers";

/**
 * Pastikan pengguna adalah PASIEN yang sudah tertaut ke data rekam medis Patient dan aktif.
 * Mengembalikan { user, profile, patient }.
 * - Bila ada cookie pasien_aktif_id yang valid dan aktif untuk akun ini -> gunakan pasien tersebut.
 * - Bila tidak ada -> fallback ke pasien pertama milik akun.
 * - Bila belum tertaut -> redirect ke /pasien (onboarding).
 * - Bila nonaktif -> redirect ke /pasien?status=nonaktif.
 */
export async function requirePasienTertaut(): Promise<{
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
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

/**
 * Ambil semua pasien aktif yang tertaut pada akun pengguna (anggota keluarga).
 */
export async function getDaftarPasienAkun(userId: string): Promise<Patient[]> {
  return await prisma.patient.findMany({
    where: { userId, aktif: true },
    orderBy: { createdAt: "asc" },
  });
}
