"use client";

import * as Yup from "yup";
import type { Staff, StaffPosition } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";

export type StaffValues = {
  full_name: string;
  email: string;
  phone: string;
  position: StaffPosition;
};

const schema = Yup.object({
  full_name: Yup.string().trim().required("Enter their name"),
  email: Yup.string().trim().email("Enter a valid email").required("Enter their email"),
  phone: Yup.string().trim().required("Enter their phone number"),
});

export default function StaffForm({
  staff,
  onSave,
}: {
  staff?: Staff;
  onSave: (values: StaffValues) => Promise<void>;
}) {
  return (
    <FormikForm<StaffValues>
      initialValues={{
        full_name: staff?.full_name ?? "",
        email: staff?.email ?? "",
        phone: staff?.phone ?? "",
        position: staff?.position ?? "PORTER",
      }}
      validationSchema={schema}
      onSubmit={onSave}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <FormInput name="full_name" label="Full name" />
        <FormInput name="email" label="Email" type="email" />
        <FormInput name="phone" label="Phone number" type="tel" />
        <FormSelect
          name="position"
          label="Position"
          hint="Managers use the admin portal and porters use the porter portal. Others have neither."
          options={[
            { value: "MANAGER", label: "Manager" },
            { value: "PORTER", label: "Porter" },
            { value: "CLEANER", label: "Cleaner" },
            { value: "OTHER", label: "Other" },
          ]}
        />
      </div>
      <SubmitButton>{staff ? "Save changes" : "Add staff"}</SubmitButton>
    </FormikForm>
  );
}
