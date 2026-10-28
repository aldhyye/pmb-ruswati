import { requirePasien, getDaftarPasienAkun } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBerandaPasienData } from "@/lib/queries/pasien-portal";
import { OnboardingView } from "./_components/onboarding-view";
import { DashboardPasienView } from "./_components/dashboard-pasien-view";
import { StatusNonaktifAlert } from "./_components/status-nonaktif-alert";

export const metadata = {
  title: "Beranda Portal Pasien",
};

interface PasienPageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function PasienPage({ searchParams }: PasienPageProps) {
  const [{ user }, params] = await Promise.all([
    requirePasien(),
    searchParams,
  ]);

  const { cookies } = await import("next/headers");
  let activeCookieId: string | undefined;
  try {
    const cookieStore = await cookies();
    activeCookieId = cookieStore.get("pasien_aktif_id")?.value;
  } catch {
    // di luar konteks request
  }

  // Gunakan daftar pasien aktif ber-cache (sudah dimuat oleh PasienLayout)
  const activePatients = await getDaftarPasienAkun(user.id);
  let patient: (typeof activePatients)[number] | null =
    (activeCookieId
      ? activePatients.find((p) => p.id === activeCookieId)
      : undefined) ??
    activePatients[0] ??
    null;

  // Hanya kueri ke DB lagi bila tidak ada pasien aktif (cek apakah belum tertaut vs dinonaktifkan)
  if (!patient) {
    patient = await prisma.patient.findFirst({
      where: { userId: user.id },
    });
  }

  const isNonaktif =
    params.status === "nonaktif" || (patient !== null && !patient.aktif);

  if (isNonaktif) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-ink leading-tight">
          Portal Pasien
        </h1>
        <StatusNonaktifAlert />
      </div>
    );
  }

  if (!patient) {
    return <OnboardingView userEmail={user.email ?? ""} />;
  }

  const data = await getBerandaPasienData(patient.id);

  return <DashboardPasienView namaPasien={patient.nama} data={data} />;
}
