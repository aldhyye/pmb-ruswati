import React from "react";

interface BerandaHeaderProps {
  tanggalLengkap: string;
}

export function BerandaHeader({ tanggalLengkap }: BerandaHeaderProps) {
  return (
    <div className="space-y-1">
      <h1 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
        Beranda
      </h1>
      <p className="text-xs sm:text-sm text-ink-2">
        {tanggalLengkap}
      </p>
    </div>
  );
}
