"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { bacaKembali, labelKembali } from "@/lib/navigasi";

interface BackLinkProps {
  fallback?: string;
  explicitKembali?: string | null;
  className?: string;
}

export function BackLink({
  fallback = "/bidan/pasien",
  explicitKembali,
  className = "",
}: BackLinkProps) {
  const searchParams = useSearchParams();
  const rawKembali =
    explicitKembali !== undefined ? explicitKembali : searchParams.get("kembali");

  const targetUrl = bacaKembali(rawKembali, fallback);
  const targetLabel = labelKembali(targetUrl);

  return (
    <div className={`mb-3 ${className}`}>
      <Link
        href={targetUrl}
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-md py-1 px-1 -ml-1 select-none"
      >
        <span>&larr;</span>
        <span>{targetLabel}</span>
      </Link>
    </div>
  );
}
