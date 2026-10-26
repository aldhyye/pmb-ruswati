import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requirePasien } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DaftarKeluargaView } from "./_components/daftar-keluarga-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Anggota Keluarga",
};

export default async function KeluargaPage() {
  const { user } = await requirePasien();

  const patients = await prisma.patient.findMany({
    where: { userId: user.id, aktif: true },
    orderBy: { createdAt: "asc" },
  });

  if (patients.length === 0) {
    redirect("/pasien");
  }

  const cookieStore = await cookies();
  const activeCookieId = cookieStore.get("pasien_aktif_id")?.value;

  return (
    <DaftarKeluargaView
      patients={patients}
      activePatientId={activeCookieId}
    />
  );
}
