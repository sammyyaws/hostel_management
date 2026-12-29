"use client";

import { useFormikContext } from "formik";
import type { ComponentProps } from "react";
import { Button } from "../ui/Button";

/** Shows a spinner while the surrounding form is being sent. */
export default function SubmitButton(props: ComponentProps<typeof Button>) {
  const { isSubmitting } = useFormikContext();
  return <Button type="submit" loading={isSubmitting} {...props} />;
}
