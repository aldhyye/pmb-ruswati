"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { clearAllPmbDrafts } from "@/lib/draft";

interface LogoutButtonProps {
  id?: string;
  className?: string;
  variant?: "mobile" | "sidebar";
}

export function LogoutButton({ id, className, variant = "sidebar" }: LogoutButtonProps) {
  const handleClick = () => {
    clearAllPmbDrafts();
  };

  if (variant === "mobile") {
    return (
      <button
        id={id}
        type="submit"
        onClick={handleClick}
        aria-label="Keluar akun"
        className={
          className ||
          "flex items-center gap-1.5 px-3 min-h-12 text-xs font-medium text-danger hover:bg-danger-bg rounded-md border border-line transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
        }
      >
        <LogOut size={14} aria-hidden />
        <span>Keluar</span>
      </button>
    );
  }

  return (
    <button
      id={id}
      type="submit"
      onClick={handleClick}
      className={
        className ||
        "w-full flex items-center justify-center gap-2 min-h-12 px-3 text-xs font-medium text-danger hover:bg-danger-bg rounded-md border border-line transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-teal-700 cursor-pointer"
      }
    >
      <LogOut size={14} aria-hidden />
      <span>Keluar</span>
    </button>
  );
}
