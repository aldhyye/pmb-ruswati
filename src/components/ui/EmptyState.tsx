import React from "react";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/**
 * EmptyState: tampilan ketika data kosong atau tidak ditemukan.
 * Mengikuti aturan desain PMB Ruswati (border 1px, tanpa ilustrasi dekoratif berlebihan).
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`bg-card border border-line rounded-lg p-8 sm:p-12 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-14 h-14 rounded-full bg-sunken text-ink-2 flex items-center justify-center mb-4 shrink-0">
        {icon}
      </div>
      <h3 className="text-base sm:text-lg font-semibold text-ink leading-tight mb-2">
        {title}
      </h3>
      {description && (
        <div className="text-sm text-ink-2 max-w-md leading-relaxed mb-6">
          {description}
        </div>
      )}
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
}
