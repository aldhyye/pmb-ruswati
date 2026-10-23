"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

/**
 * Tombol utama/sekunder.
 * - Target sentuh minimal 48px (min-h-12).
 * - Cincin fokus: 2px putih lalu 2px teal-700.
 * - Tidak ada gradien atau bayangan, sesuai Design Brief.
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", fullWidth = false, className = "", children, disabled, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 min-h-12 px-5 text-sm font-medium leading-none rounded-[12px] border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-[#0F5C55] focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 cursor-pointer";

    const variants: Record<Variant, string> = {
      primary:
        "bg-[#0F5C55] text-white border-transparent hover:bg-[#0B4540] active:bg-[#0B4540]",
      secondary:
        "bg-white text-[#0F5C55] border-[#E4DDD0] hover:bg-[#E3F0EE] active:bg-[#E3F0EE]",
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`${base} ${variants[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

export { Button };
