"use client";

import { useField } from "formik";
import { useState, type InputHTMLAttributes } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import FieldShell, { errorProps } from "./FieldShell";

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  name: string;
  label: string;
  hint?: string;
};

export default function FormInput({ name, label, hint, type = "text", ...props }: FormInputProps) {
  const [field, meta] = useField(name);
  const [visible, setVisible] = useState(false);
  const error = meta.touched ? meta.error : undefined;
  const isPassword = type === "password";

  return (
    <FieldShell name={name} label={label} hint={hint} error={error}>
      <div className="relative">
        <input
          {...field}
          {...props}
          {...errorProps(name, error)}
          type={isPassword && visible ? "text" : type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-on-surface-variant"
          >
            {visible ? <FaEyeSlash /> : <FaEye />}
          </button>
        )}
      </div>
    </FieldShell>
  );
}
