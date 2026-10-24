import React from "react";
import { Badge } from "@/components/ui/Badge";
import { HeartPulse, Syringe, ShieldCheck, Stethoscope } from "lucide-react";
import type { JenisKunjungan } from "@/generated/prisma/client";

interface JenisBadgeProps {
  jenis: JenisKunjungan | string;
  className?: string;
}

export function JenisBadge({ jenis, className }: JenisBadgeProps) {
  switch (jenis) {
    case "ANC":
      return (
        <Badge
          variant="success"
          icon={<HeartPulse size={12} />}
          className={className}
        >
          ANC
        </Badge>
      );
    case "IMUNISASI":
      return (
        <Badge
          variant="neutral"
          icon={<Syringe size={12} />}
          className={className}
        >
          Imunisasi
        </Badge>
      );
    case "KB":
      return (
        <Badge
          variant="warning"
          icon={<ShieldCheck size={12} />}
          className={className}
        >
          KB
        </Badge>
      );
    case "UMUM":
    default:
      return (
        <Badge
          variant="neutral"
          icon={<Stethoscope size={12} />}
          className={className}
        >
          Umum
        </Badge>
      );
  }
}
