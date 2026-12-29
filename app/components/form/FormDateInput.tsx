import type { ComponentProps } from "react";
import FormInput from "./FormInput";

export default function FormDateInput(props: ComponentProps<typeof FormInput>) {
  return <FormInput type="date" {...props} />;
}
