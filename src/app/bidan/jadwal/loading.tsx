import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingJadwalBidan() {
  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
      role="status"
      aria-label="Memuat jadwal praktik"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="flex gap-2 border-b border-line pb-3">
        <Skeleton className="h-10 w-36 rounded-md" />
        <Skeleton className="h-10 w-44 rounded-md" />
      </div>

      <Skeleton className="h-12 w-full rounded-md" />

      <div className="bg-card border border-line rounded-lg divide-y divide-line">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-6 w-24 rounded-sm" />
          </div>
        ))}
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

