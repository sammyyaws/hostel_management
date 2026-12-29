"use client";

import Link from "next/link";
import * as Yup from "yup";
import AuthHeading from "@/app/components/form/AuthHeading";
import FormInput from "@/app/components/form/FormInput";
import FormikForm from "@/app/components/form/FormikForm";
import SubmitButton from "@/app/components/form/SubmitButton";
import { Alert } from "@/app/components/ui/States";
import { useRequestPasswordResetMutation } from "@/services/authApi";

const schema = Yup.object({
  email: Yup.string().trim().email("Enter a valid email").required("Enter your email"),
});

export default function ForgotPasswordPage() {
  const [request, { data }] = useRequestPasswordResetMutation();

  return (
    <>
      <AuthHeading
        title="Reset your password"
        text="Enter your email and we will send you a link to choose a new one."
      />
      {data ? (
        <Alert tone="success">{data.detail}</Alert>
      ) : (
        <FormikForm
          initialValues={{ email: "" }}
          validationSchema={schema}
          onSubmit={async (values) => {
            await request(values).unwrap();
          }}
        >
          <FormInput name="email" label="Email" type="email" autoComplete="email" />
          <SubmitButton size="lg" className="w-full">
            Send link
          </SubmitButton>
        </FormikForm>
      )}
      <Link
        href="/login"
        className="mt-8 block text-center text-sm font-semibold text-primary-ink hover:underline"
      >
        Back to sign in
      </Link>
    </>
  );
}
