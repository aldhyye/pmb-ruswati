import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingBerandaBidan() {
  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
      role="status"
      aria-label="Memuat beranda"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-12 w-44 rounded-md" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card border border-line rounded-lg p-5 space-y-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-card border border-line rounded-lg p-5 space-y-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
        </div>
        <div className="lg:col-span-7 bg-card border border-line rounded-lg p-5 space-y-4">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-14 w-full rounded-md" />
          <Skeleton className="h-14 w-full rounded-md" />
        </div>
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

