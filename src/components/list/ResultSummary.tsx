interface ResultSummaryProps {
  dari: number;
  sampai: number;
  total: number;
  entityName?: string;
  className?: string;
}

export function ResultSummary({
  dari,
  sampai,
  total,
  entityName = "data",
  className = "",
}: ResultSummaryProps) {
  if (total <= 0) {
    return (
      <p
        aria-live="polite"
        className={`text-xs text-ink-2 font-medium ${className}`}
      >
        Tidak ada {entityName}
      </p>
    );
  }

  return (
    <p
      aria-live="polite"
      className={`text-xs text-ink-2 font-medium tabular-nums ${className}`}
    >
      Menampilkan{" "}
      <span className="font-semibold text-ink">
        {dari}&ndash;{sampai}
      </span>{" "}
      dari <span className="font-semibold text-ink">{total}</span> {entityName}
    </p>
  );
}
