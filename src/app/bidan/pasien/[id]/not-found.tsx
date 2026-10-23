import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { UserX, ArrowLeft } from "lucide-react";

export default function PasienNotFound() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-lg mx-auto min-h-[60vh] flex items-center justify-center">
      <EmptyState
        icon={<UserX size={32} />}
        title="Pasien tidak ditemukan"
        description="Data pasien yang Anda cari tidak ditemukan atau telah dinonaktifkan dari sistem rekam medis."
        action={
          <Link
            href="/bidan/pasien"
            className="inline-flex items-center gap-2 min-h-12 px-5 text-sm font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
          >
            <ArrowLeft size={16} aria-hidden />
            <span>Kembali ke daftar pasien</span>
          </Link>
        }
      />
    </div>
  );
}
