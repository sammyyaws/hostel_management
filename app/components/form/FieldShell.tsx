import type { ReactNode } from "react";

/** Label, hint and error message shared by every form field. */
export default function FieldShell({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-on-surface-variant">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Accessibility attributes that tie an input to its error message. */
export const errorProps = (name: string, error?: string) => ({
  id: name,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${name}-error` : undefined,
  className: `field ${error ? "border-error" : ""}`,
});
