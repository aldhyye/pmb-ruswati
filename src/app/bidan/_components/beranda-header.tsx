"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

interface BerandaHeaderProps {
  sapaan: string;
  tanggalLengkap: string;
}

export function BerandaHeader({
  sapaan,
  tanggalLengkap,
}: BerandaHeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/bidan/pasien?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/bidan/pasien");
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      {/* Sisi Kiri: Sapaan & Tanggal */}
      <div>
        <p className="text-xs font-semibold text-teal-700 tracking-wide uppercase">
          Praktik Mandiri Bidan Ruswati
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight mt-0.5">
          {sapaan}, Bidan
        </h1>
        <p className="text-xs sm:text-sm text-ink-2 mt-1">
          {tanggalLengkap}
        </p>
      </div>

      {/* Sisi Kanan / HP Bawah: SearchField Pasien */}
      <form
        onSubmit={handleSearchSubmit}
        className="relative w-full sm:w-80 shrink-0"
      >
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2 pointer-events-none"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari pasien (nama atau No. RM)"
          aria-label="Cari pasien (nama atau No. RM)"
          className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-line bg-card text-xs sm:text-sm text-ink placeholder:text-ink-2/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 shadow-none min-h-11"
        />
      </form>
    </div>
  );
}
