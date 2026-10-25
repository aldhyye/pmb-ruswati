"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { isFormOrWizardPath } from "./bidan-nav-utils";

interface BidanContentWrapperProps {
  children: React.ReactNode;
}

export function BidanContentWrapper({ children }: BidanContentWrapperProps) {
  const pathname = usePathname();
  const isFormOrWizard = isFormOrWizardPath(pathname);

  return (
    <main
      id="konten-utama"
      tabIndex={-1}
      className={`flex-1 min-w-0 focus:outline-none ${
        isFormOrWizard ? "pb-6 lg:pb-8" : "pb-20 lg:pb-8"
      }`}
    >
      {children}
    </main>
  );
}
