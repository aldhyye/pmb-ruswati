"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { isPasienFormPath } from "./pasien-nav-utils";

interface PasienContentWrapperProps {
  children: React.ReactNode;
}

export function PasienContentWrapper({ children }: PasienContentWrapperProps) {
  const pathname = usePathname();
  const isForm = isPasienFormPath(pathname);

  return (
    <main
      id="konten-utama-pasien"
      tabIndex={-1}
      className={`flex-1 min-w-0 focus:outline-none ${
        isForm ? "pb-6 lg:pb-10" : "pb-24 lg:pb-10"
      }`}
    >
      <div className="w-full max-w-[720px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
        {children}
      </div>
    </main>
  );
}
