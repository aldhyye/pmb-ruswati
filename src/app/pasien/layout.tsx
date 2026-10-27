import type { Metadata } from "next";
import { requirePasien } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PasienNav } from "@/components/navigation/PasienNav";
import { PasienContentWrapper } from "@/components/navigation/PasienContentWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    template: "%s | PMB Ruswati",
    default: "Portal Pasien | PMB Ruswati",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PasienLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requirePasien();

  const rawPatients = await prisma.patient.findMany({
    where: { userId: user.id, aktif: true },
    select: { id: true, nama: true, tanggalLahir: true },
    orderBy: { createdAt: "asc" },
  });

  const { hitungUsia } = await import("@/lib/usia");
  const { kategoriUmur } = await import("@/lib/kategori-umur");

  const labelKategori: Record<string, string> = {
    balita: "Balita",
    anak: "Anak",
    remaja: "Remaja",
    dewasa: "Dewasa",
    lansia: "Lansia",
  };

  const patients = rawPatients.map((p) => {
    const u = hitungUsia(p.tanggalLahir);
    const usiaText = u.tahun > 0 ? `${u.tahun} thn` : `${u.totalBulan} bln`;
    const kat = kategoriUmur(p.tanggalLahir);
    return {
      id: p.id,
      nama: p.nama,
      infoRingkas: `${labelKategori[kat] || "Umum"} • ${usiaText}`,
    };
  });

  const { cookies } = await import("next/headers");
  let activeCookieId: string | undefined;
  try {
    const cookieStore = await cookies();
    activeCookieId = cookieStore.get("pasien_aktif_id")?.value;
  } catch {
    // di luar konteks request
  }

  const activePatientId =
    activeCookieId && patients.some((p) => p.id === activeCookieId)
      ? activeCookieId
      : patients[0]?.id;

  const tertaut = patients.length > 0;

  return (
    <div className="min-h-screen bg-paper flex flex-col text-ink font-sans antialiased selection:bg-teal-50 selection:text-teal-800">
      {/* Mobile top app bar */}
      <PasienNav
        mode="mobile-top"
        tertaut={tertaut}
        userEmail={user.email ?? undefined}
        patients={patients}
        activePatientId={activePatientId}
      />

      {/* Desktop horizontal top navigation */}
      <PasienNav
        mode="desktop"
        tertaut={tertaut}
        userEmail={user.email ?? undefined}
        patients={patients}
        activePatientId={activePatientId}
      />

      {/* Konten utama maksimal 720px dengan batas padding bawah aman */}
      <PasienContentWrapper>{children}</PasienContentWrapper>

      {/* Mobile bottom navigation (4 item, disembunyikan pada rute form) */}
      <PasienNav
        mode="mobile-bottom"
        tertaut={tertaut}
        userEmail={user.email ?? undefined}
        patients={patients}
        activePatientId={activePatientId}
      />
    </div>
  );
}
