"use client";

import { useSearchParams } from "next/navigation";
import * as Yup from "yup";
import AuthHeading from "@/app/components/form/AuthHeading";
import FormInput from "@/app/components/form/FormInput";
import FormikForm from "@/app/components/form/FormikForm";
import SubmitButton from "@/app/components/form/SubmitButton";
import { LinkButton } from "@/app/components/ui/Button";
import { Alert } from "@/app/components/ui/States";
import { useConfirmPasswordResetMutation } from "@/services/authApi";

const schema = Yup.object({
  password: Yup.string().min(8, "Use at least 8 characters").required("Choose a password"),
  confirm: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords do not match")
    .required("Enter the password again"),
});

export default function ResetPasswordPage() {
  const params = useSearchParams();
  const uid = params.get("uid");
  const token = params.get("token");
  const [confirmReset, { isSuccess }] = useConfirmPasswordResetMutation();

  if (isSuccess) {
    return (
      <>
        <AuthHeading title="Password changed" text="You can now sign in with your new password." />
        <LinkButton href="/login" size="lg">
          Sign in
        </LinkButton>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Choose a new password" text="Use at least 8 characters." />
      {uid && token ? (
        <FormikForm
          initialValues={{ password: "", confirm: "" }}
          validationSchema={schema}
          onSubmit={async ({ password }) => {
            await confirmReset({ uid, token, password }).unwrap();
          }}
        >
          <FormInput
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
          />
          <FormInput
            name="confirm"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
          />
          <SubmitButton size="lg" className="w-full">
            Save password
          </SubmitButton>
        </FormikForm>
      ) : (
        <div className="space-y-6">
          <Alert>This link is incomplete. Open the link from your email again.</Alert>
          <LinkButton href="/forgot-password" variant="outline">
            Request a new link
          </LinkButton>
        </div>
      )}
    </>
  );
}
