import { Skeleton } from "@/components/ui/Skeleton";

export default function MemuatPortalPasien() {
  return (
    <div className="space-y-5" role="status" aria-label="Memuat halaman">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}
