import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requirePasien, getDaftarPasienAkun } from "@/lib/auth";
import { DaftarKeluargaView } from "./_components/daftar-keluarga-view";

export const metadata = {
  title: "Anggota Keluarga",
};

export default async function KeluargaPage() {
  const { user } = await requirePasien();

  const patients = await getDaftarPasienAkun(user.id);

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
