import { requireBidan } from "@/lib/auth";
import { PatientForm } from "@/components/patient/PatientForm";

export const instant = false;
export const metadata = { title: "Tambah Pasien Baru" };

interface PageProps {
  searchParams: Promise<{ nama?: string }>;
}

export default async function TambahPasienPage({ searchParams }: PageProps) {
  // 1. Keamanan: wajib peran BIDAN
  await requireBidan();

  const resolved = await searchParams;
  const defaultNama = resolved.nama || "";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <PatientForm defaultNama={defaultNama} />
    </div>
  );
}
