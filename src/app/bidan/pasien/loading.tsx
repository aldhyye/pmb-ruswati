import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingDaftarPasien() {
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

      {/* SearchField Skeleton */}
      <Skeleton className="h-12 w-full rounded-md" />

      {/* Tabel / Daftar Skeleton */}
      <div className="bg-card border border-line rounded-lg overflow-hidden">
        <div className="p-4 border-b border-line">
          <Skeleton className="h-5 w-32" />
        </div>
        <div className="divide-y divide-line">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-48" />
              </div>
              <Skeleton className="h-4 w-20 hidden sm:block" />
              <Skeleton className="h-6 w-24 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
