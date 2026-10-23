import { InputHTMLAttributes, forwardRef, useId } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  /** Suffix opsional di kanan input (mis. tombol tampilkan sandi) */
  suffix?: React.ReactNode;
}

/**
 * FormField: label selalu di atas, error di bawah.
 * - Border 1px, tanpa bayangan.
 * - Radius 8px (input).
 * - Cincin fokus teal-700.
 * - Target sentuh min 48px (min-h-12 pada input).
 */
const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, error, suffix, className = "", id: idProp, ...props }, ref) => {
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const errorId = `${id}-error`;

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={id}
          className="text-sm font-medium text-[#1E2A28] leading-tight"
        >
          {label}
        </label>

        <div className="relative flex items-center">
          <input
            ref={ref}
            id={id}
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            className={`
              w-full min-h-12 px-3 py-2 text-sm text-[#1E2A28]
              bg-white border border-[#E4DDD0] rounded-[8px]
              placeholder:text-[#8A948F]
              focus-visible:outline-none
              focus-visible:ring-[3px] focus-visible:ring-[#0F5C55]
              focus-visible:ring-offset-2 focus-visible:ring-offset-white
              aria-[invalid=true]:border-[#B3261E]
              disabled:bg-[#F3EEE6] disabled:cursor-not-allowed
              ${suffix ? "pr-12" : ""}
              ${className}
            `}
            {...props}
          />
          {suffix && (
            <div className="absolute right-1 inset-y-0 flex items-center">
              {suffix}
            </div>
          )}
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs text-[#B3261E] leading-tight"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

FormField.displayName = "FormField";

export { FormField };
