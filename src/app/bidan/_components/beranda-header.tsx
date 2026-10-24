import React from "react";

interface BerandaHeaderProps {
  tanggalLengkap: string;
}

export function BerandaHeader({ tanggalLengkap }: BerandaHeaderProps) {
  return (
    <div className="space-y-1">
      <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
        Beranda
      </h1>
      <p className="text-xs sm:text-sm text-ink-2">
        {tanggalLengkap}
      </p>
    </div>
  );
}
