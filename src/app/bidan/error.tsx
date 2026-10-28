"use client";

import { PanelGalat } from "@/components/ui/PanelGalat";

export default function BidanGlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PanelGalat
      error={error}
      reset={reset}
    />
  );
}
