"use client";

import { useField } from "formik";
import FieldShell, { errorProps } from "./FieldShell";

type FormSelectProps = {
  name: string;
  label: string;
  options: { value: string | number; label: string }[];
  /** Leave out when the field always has a value. */
  placeholder?: string;
  hint?: string;
  disabled?: boolean;
};

export default function FormSelect({
  name,
  label,
  options,
  placeholder,
  hint,
  disabled,
}: FormSelectProps) {
  const [field, meta] = useField(name);
  const error = meta.touched ? meta.error : undefined;

  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      <select {...field} disabled={disabled} {...errorProps(name, error)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
