import { UserCheck } from "lucide-react";

/** Info akun singkat (peran dan email) untuk sidebar desktop dan panel menu HP. */
export function BidanAkunInfo({ email }: { email: string | undefined }) {
  return (
    <div className="flex items-center gap-2.5 px-2 py-1">
      <div className="shrink-0 w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center">
        <UserCheck size={16} className="text-teal-700" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-teal-700 uppercase tracking-wide">
          Bidan
        </p>
        <p className="text-xs font-medium text-ink truncate" title={email}>
          {email}
        </p>
      </div>
    </div>
  );
}
