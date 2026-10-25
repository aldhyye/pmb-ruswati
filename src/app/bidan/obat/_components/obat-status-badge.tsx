import React from "react";
import { Badge } from "@/components/ui/Badge";
import {
  AlertOctagon,
  AlertTriangle,
  AlertCircle,
  Clock,
  CheckCircle2,
  PowerOff,
} from "lucide-react";
import type { StatusStok, StatusKedaluwarsa } from "@/lib/stok";

interface ObatStatusBadgeProps {
  statusStok: StatusStok;
  statusKedaluwarsa: StatusKedaluwarsa;
  stokTersedia: number;
  stokKedaluwarsa?: number;
  aktif?: boolean;
  className?: string;
}

/**
 * Menampilkan badge status obat sesuai aturan Design Brief:
 * - Status selalu ikon + kata.
 * - Nonaktif = neutral (abu-abu/sunken).
 * - Tanpa merah kecuali Kedaluwarsa / Habis (Habis & Kedaluwarsa = danger).
 * - Menipis & Hampir kedaluwarsa = warning (kuning/amber).
 * - Aman = success (hijau).
 */
export function ObatStatusBadge({
  statusStok: sStok,
  statusKedaluwarsa: sExp,
  stokTersedia,
  stokKedaluwarsa = 0,
  aktif,
  className = "",
}: ObatStatusBadgeProps) {
  if (aktif === false) {
    return (
      <Badge
        variant="neutral"
        icon={<PowerOff size={13} />}
        className={className}
      >
        Nonaktif
      </Badge>
    );
  }

  if (stokTersedia <= 0) {
    return (
      <Badge
        variant="danger"
        icon={<AlertOctagon size={13} />}
        className={className}
      >
        Habis
      </Badge>
    );
  }

  if (stokKedaluwarsa > 0 && stokTersedia <= 0) {
    return (
      <Badge
        variant="danger"
        icon={<AlertTriangle size={13} />}
        className={className}
      >
        Kedaluwarsa
      </Badge>
    );
  }

  if (sStok === "menipis") {
    return (
      <Badge
        variant="warning"
        icon={<AlertCircle size={13} />}
        className={className}
      >
        Menipis
      </Badge>
    );
  }

  if (sExp === "hampir") {
    return (
      <Badge
        variant="warning"
        icon={<Clock size={13} />}
        className={className}
      >
        Hampir kedaluwarsa
      </Badge>
    );
  }

  if (stokKedaluwarsa > 0) {
    return (
      <Badge
        variant="warning"
        icon={<AlertTriangle size={13} />}
        className={className}
      >
        Ada kedaluwarsa
      </Badge>
    );
  }

  return (
    <Badge
      variant="success"
      icon={<CheckCircle2 size={13} />}
      className={className}
    >
      Aman
    </Badge>
  );
}
