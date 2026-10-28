import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata = {
  title: "Halaman tidak ditemukan",
};

export default function HalamanTidakDitemukan() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12 bg-paper">
      <div className="w-full max-w-md">
        <EmptyState
          icon={<SearchX size={28} aria-hidden />}
          title="Halaman tidak ditemukan"
          description="Alamat yang Anda buka tidak ada atau sudah dipindahkan."
          action={
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-12 px-5 text-sm font-medium rounded-md bg-teal-700 text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              Ke halaman awal
            </Link>
          }
        />
      </div>
    </main>
  );
}
