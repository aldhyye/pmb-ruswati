import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingRiwayatPasien() {
  return (
    <div className="space-y-5" role="status" aria-label="Memuat riwayat kunjungan">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

