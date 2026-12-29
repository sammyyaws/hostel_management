"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as Yup from "yup";
import AuthHeading from "@/app/components/form/AuthHeading";
import FormInput from "@/app/components/form/FormInput";
import FormikForm from "@/app/components/form/FormikForm";
import SubmitButton from "@/app/components/form/SubmitButton";
import { homeFor, safeNext, signedIn } from "@/features/auth/authSlice";
import { useAppDispatch } from "@/lib/hooks";
import { useLoginMutation } from "@/services/authApi";
import { baseApi } from "@/services/baseApi";

const schema = Yup.object({
  login: Yup.string().trim().required("Enter your email or student ID"),
  password: Yup.string().required("Enter your password"),
});

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const [login] = useLoginMutation();

  return (
    <>
      <AuthHeading title="Welcome back" text="Sign in to manage your stay." />
      <FormikForm
        initialValues={{ login: params.get("email") ?? "", password: "" }}
        validationSchema={schema}
        onSubmit={async (values) => {
          const session = await login(values).unwrap();
          dispatch(baseApi.util.resetApiState());
          dispatch(signedIn(session));
          router.replace(safeNext(params.get("next")) ?? homeFor(session.user.role));
        }}
      >
        <FormInput name="login" label="Email or student ID" autoComplete="username" />
        <FormInput
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
        />
        <Link
          href="/forgot-password"
          className="block text-right text-sm font-semibold text-primary-ink hover:underline"
        >
          Forgot password?
        </Link>
        <SubmitButton size="lg" className="w-full">
          Sign in
        </SubmitButton>
      </FormikForm>
      <p className="mt-8 text-center text-sm text-on-surface-variant">
        New here?{" "}
        <Link
          href={`/signup?${params}`}
          className="font-semibold text-primary-ink hover:underline"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
