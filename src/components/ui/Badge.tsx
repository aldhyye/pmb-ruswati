import React from "react";

export type BadgeVariant = "neutral" | "success" | "warning" | "danger";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const variantStyles: Record<BadgeVariant, string> = {
  neutral: "bg-sunken text-ink border-line",
  success: "bg-success-bg text-success border-success/30",
  warning: "bg-warning-bg text-warning border-warning/30",
  danger: "bg-danger-bg text-danger border-danger/30",
};

/**
 * Badge status sesuai Design Brief PMB Ruswati:
 * - Wajib selalu menyertakan ikon + kata (jangan hanya warna).
 * - Radius 8px (rounded-sm), border 1px tanpa bayangan.
 */
export function Badge({
  variant = "neutral",
  icon,
  children,
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-sm border leading-none ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0" aria-hidden>{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
