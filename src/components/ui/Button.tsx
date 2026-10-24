"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  fullWidth?: boolean;
}

/**
 * Tombol utama/sekunder/ghost.
 * - Target sentuh minimal 48px (min-h-12).
 * - Cincin fokus: 2px putih lalu 2px teal-700.
 * - Tidak ada gradien atau bayangan, sesuai Design Brief.
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", fullWidth = false, className = "", children, disabled, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 min-h-12 px-5 text-sm font-medium leading-none rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-teal-700 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 cursor-pointer";

    const variants: Record<Variant, string> = {
      primary:
        "bg-teal-700 text-white border-transparent hover:bg-teal-800 active:bg-teal-800",
      secondary:
        "bg-white text-teal-700 border-line hover:bg-teal-50 active:bg-teal-50",
      ghost:
        "bg-transparent text-ink-2 border-transparent hover:text-ink hover:bg-sunken active:bg-sunken",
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
