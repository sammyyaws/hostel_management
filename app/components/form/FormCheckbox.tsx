"use client";

import { useField } from "formik";
import type { ReactNode } from "react";

export default function FormCheckbox({ name, label }: { name: string; label: ReactNode }) {
  const [field, meta] = useField({ name, type: "checkbox" });

  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input {...field} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
        <span>{label}</span>
      </label>
      {meta.touched && meta.error && (
        <p className="mt-1.5 text-xs font-medium text-error">{meta.error}</p>
      )}
    </div>
  );
}
