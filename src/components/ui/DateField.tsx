import React, { forwardRef, useId } from "react";

export interface DateFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
  helperText?: string;
  shortcuts?: React.ReactNode;
  containerClassName?: string;
}

/**
 * Komponen DateField tunggal terstandarisasi untuk seluruh aplikasi.
 * - Input native type="date" (ketik per segmen tanpa masking/format buatan).
 * - Format internal: YYYY-MM-DD.
 * - Target sentuh minimal 48px (min-h-12) dan font 16px (text-base) mencegah auto-zoom di HP.
 * - Label selalu di atas, error selalu di bawah (role="alert").
 * - Pintasan (mis. Hari Ini, +Bulan) dirender di luar input.
 * - Mendukung ref forwarding untuk React Hook Form (register).
 */
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(
  (
    {
      id: idProp,
      label,
      error,
      helperText,
      shortcuts,
      className = "",
      containerClassName = "",
      disabled,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const id = idProp ?? (label ? generatedId : undefined);
    const errorId = id ? `${id}-error` : undefined;
    const helperId = id ? `${id}-helper` : undefined;

    return (
      <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
        {label && (
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={id}
              className="text-sm font-medium text-ink leading-tight"
            >
              {label}
              {required && <span className="text-danger ml-0.5">*</span>}
            </label>
            {shortcuts && <div className="shrink-0">{shortcuts}</div>}
          </div>
        )}

        <div className="relative">
          <input
            ref={ref}
            id={id}
            type="date"
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : helperText ? helperId : undefined
            }
            className={`
              w-full min-h-12 px-3 py-2 text-base text-ink tabular-nums
              bg-white border border-line rounded-md
              focus-visible:outline-none
              focus-visible:ring-[3px] focus-visible:ring-teal-700
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
              aria-invalid:border-danger
              disabled:bg-sunken disabled:text-ink-2/60 disabled:cursor-not-allowed
              transition-colors
              ${className}
            `}
            {...props}
          />
        </div>

        {!label && shortcuts && <div className="mt-1">{shortcuts}</div>}

        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs text-danger font-medium leading-tight"
          >
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperId} className="text-xs text-ink-2 leading-tight">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

DateField.displayName = "DateField";
