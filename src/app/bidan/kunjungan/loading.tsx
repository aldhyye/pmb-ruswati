import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingKunjunganBidan() {
  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
      role="status"
      aria-label="Memuat register kunjungan"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-12 w-40 rounded-md" />
      </div>

      <Skeleton className="h-12 w-full rounded-md" />

      <div className="bg-card border border-line rounded-lg divide-y divide-line">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-52" />
            </div>
            <Skeleton className="h-6 w-20 rounded-sm" />
          </div>
        ))}
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

