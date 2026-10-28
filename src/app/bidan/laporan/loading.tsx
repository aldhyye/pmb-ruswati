import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingLaporanBidan() {
  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
      role="status"
      aria-label="Memuat laporan"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-card border border-line rounded-lg p-5 space-y-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

