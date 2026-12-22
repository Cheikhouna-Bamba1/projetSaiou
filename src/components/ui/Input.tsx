import { useId, type ComponentProps } from "react";

export const fieldClass =
  "min-h-11 w-full border border-line bg-white px-3 text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none aria-invalid:border-danger";

type InputProps = ComponentProps<"input"> & { label: string; error?: string };

export function Input({
  label,
  error,
  id,
  className = "",
  ...props
}: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = `${inputId}-erreur`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-ink text-sm">
        {label}
      </label>
      <input
        id={inputId}
        className={fieldClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
