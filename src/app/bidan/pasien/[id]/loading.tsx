import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingDetailPasien() {
  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6"
      role="status"
      aria-label="Memuat detail pasien"
    >
      <div className="bg-card border border-line rounded-lg p-5 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="flex gap-2 border-b border-line pb-3">
        <Skeleton className="h-10 w-36 rounded-md" />
        <Skeleton className="h-10 w-36 rounded-md" />
      </div>

      <div className="bg-card border border-line rounded-lg p-5 space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-20 w-full rounded-md" />
        <Skeleton className="h-20 w-full rounded-md" />
      </div>
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

