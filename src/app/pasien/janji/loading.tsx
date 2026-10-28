import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingJanjiPasien() {
  return (
    <div className="space-y-5" role="status" aria-label="Memuat janji kunjungan">
      <div className="space-y-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}

