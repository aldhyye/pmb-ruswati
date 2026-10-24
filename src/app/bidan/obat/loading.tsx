import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingDaftarObat() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-12 w-36 rounded-md" />
      </div>

      {/* Search & Filter Skeleton */}
      <div className="space-y-3">
        <Skeleton className="h-12 w-full rounded-md" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-sm" />
          <Skeleton className="h-9 w-24 rounded-sm" />
          <Skeleton className="h-9 w-32 rounded-sm" />
          <Skeleton className="h-9 w-28 rounded-sm" />
        </div>
      </div>

      {/* Tabel Skeleton */}
      <div className="bg-card border border-line rounded-lg overflow-hidden divide-y divide-line">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-6 w-20 hidden md:block" />
            <Skeleton className="h-6 w-28 rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
