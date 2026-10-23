import { Skeleton } from "@/components/ui/Skeleton";

export default function LoadingAncForm() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-140 mx-auto space-y-6">
      <Skeleton className="h-6 w-28" />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Skeleton className="h-1.5 rounded-full" />
          <Skeleton className="h-1.5 rounded-full" />
          <Skeleton className="h-1.5 rounded-full" />
        </div>
        <Skeleton className="h-8 w-60" />
      </div>

      <div className="bg-card border border-line rounded-lg p-6 space-y-5">
        <Skeleton className="h-12 w-full rounded-sm" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-12 w-full rounded-sm" />
          <Skeleton className="h-12 w-full rounded-sm" />
        </div>
        <Skeleton className="h-12 w-full rounded-sm" />
        <Skeleton className="h-20 w-full rounded-sm" />
        <div className="pt-4 border-t border-line flex justify-end">
          <Skeleton className="h-12 w-48 rounded-md" />
        </div>
      </div>
    </div>
  );
}
