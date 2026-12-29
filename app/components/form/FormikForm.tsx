"use client";

import { Form, Formik, type FormikHelpers, type FormikValues } from "formik";
import { useState, type ReactNode } from "react";
import type * as Yup from "yup";
import { apiErrorMessage } from "@/lib/apiError";
import { Alert } from "../ui/States";

type FormikFormProps<T extends FormikValues> = {
  initialValues: T;
  validationSchema?: Yup.AnyObjectSchema;
  /** Anything thrown here is shown above the form. */
  onSubmit: (values: T, helpers: FormikHelpers<T>) => void | Promise<void>;
  children: ReactNode;
  className?: string;
};

export default function FormikForm<T extends FormikValues>({
  initialValues,
  validationSchema,
  onSubmit,
  children,
  className = "space-y-5",
}: FormikFormProps<T>) {
  const [error, setError] = useState("");

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={validationSchema}
      onSubmit={async (values, helpers) => {
        setError("");
        try {
          await onSubmit(values, helpers);
        } catch (err) {
          setError(apiErrorMessage(err));
        }
      }}
    >
      <Form noValidate className={className}>
        {error && <Alert>{error}</Alert>}
        {children}
      </Form>
    </Formik>
  );
}
