import React from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  CheckCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface StatusBookingBadgeProps {
  status: string;
}

export function StatusBookingBadge({ status }: StatusBookingBadgeProps) {
  switch (status) {
    case "MENUNGGU":
      return (
        <Badge variant="warning" icon={<Clock size={12} />}>
          Menunggu
        </Badge>
      );
    case "DIKONFIRMASI":
      return (
        <Badge variant="success" icon={<CheckCircle2 size={12} />}>
          Dikonfirmasi
        </Badge>
      );
    case "SELESAI":
      return (
        <Badge variant="success" icon={<CheckCheck size={12} />}>
          Selesai
        </Badge>
      );
    case "DITOLAK":
      return (
        <Badge variant="danger" icon={<XCircle size={12} />}>
          Ditolak
        </Badge>
      );
    case "BATAL":
      return (
        <Badge variant="neutral" icon={<Ban size={12} />}>
          Batal
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}
