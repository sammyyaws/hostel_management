"use client";

import { useField } from "formik";
import FieldShell, { errorProps } from "./FieldShell";

type FormTextareaProps = {
  name: string;
  label: string;
  placeholder?: string;
  hint?: string;
  rows?: number;
};

export default function FormTextarea({ name, label, hint, rows = 4, placeholder }: FormTextareaProps) {
  const [field, meta] = useField(name);
  const error = meta.touched ? meta.error : undefined;

  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      <textarea {...field} rows={rows} placeholder={placeholder} {...errorProps(name, error)} />
    </FieldShell>
  );
}
