"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as Yup from "yup";
import AuthHeading from "@/app/components/form/AuthHeading";
import FormCheckbox from "@/app/components/form/FormCheckbox";
import FormInput from "@/app/components/form/FormInput";
import FormSelect from "@/app/components/form/FormSelect";
import FormikForm from "@/app/components/form/FormikForm";
import SubmitButton from "@/app/components/form/SubmitButton";
import { genderOptions } from "@/app/components/rooms/bookings/EligibilityModal";
import { safeNext, signedIn } from "@/features/auth/authSlice";
import { useAppDispatch } from "@/lib/hooks";
import { useLoginMutation, useRegisterMutation } from "@/services/authApi";
import { baseApi } from "@/services/baseApi";

const schema = Yup.object({
  full_name: Yup.string().trim().required("Enter your full name"),
  student_id: Yup.string().trim().required("Enter your student ID"),
  gender: Yup.string().required("Select your gender"),
  email: Yup.string().trim().email("Enter a valid email").required("Enter your email"),
  phone: Yup.string().trim().required("Enter your phone number"),
  password: Yup.string().min(8, "Use at least 8 characters").required("Choose a password"),
  confirm: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords do not match")
    .required("Enter the password again"),
  terms: Yup.boolean().oneOf([true], "Please accept the terms to continue"),
});

export default function SignupPage() {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const [register] = useRegisterMutation();
  const [login] = useLoginMutation();

  return (
    <>
      <AuthHeading title="Create your account" text="For students booking a room." />
      <FormikForm
        initialValues={{
          full_name: "",
          student_id: "",
          gender: params.get("gender") ?? "",
          email: params.get("email") ?? "",
          phone: "",
          password: "",
          confirm: "",
          terms: false,
        }}
        validationSchema={schema}
        onSubmit={async (values) => {
          const { full_name, student_id, gender, email, phone, password } = values;
          await register({ full_name, student_id, gender, email, phone, password }).unwrap();
          const session = await login({ login: email, password }).unwrap();
          dispatch(baseApi.util.resetApiState());
          dispatch(signedIn(session));
          router.replace(safeNext(params.get("next")) ?? "/students");
        }}
      >
        <FormInput name="full_name" label="Full name" autoComplete="name" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput name="student_id" label="Student ID" />
          <FormSelect
            name="gender"
            label="Gender"
            placeholder="Select"
            options={genderOptions}
          />
        </div>
        <FormInput name="email" label="Email" type="email" autoComplete="email" />
        <FormInput name="phone" label="Phone number" type="tel" autoComplete="tel" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters"
          />
          <FormInput
            name="confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
          />
        </div>
        <FormCheckbox
          name="terms"
          label={
            <>
              I agree to the{" "}
              <Link href="/terms" target="_blank" className="font-semibold text-primary-ink underline">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" target="_blank" className="font-semibold text-primary-ink underline">
                privacy policy
              </Link>
            </>
          }
        />
        <SubmitButton size="lg" className="w-full">
          Create account
        </SubmitButton>
      </FormikForm>
      <p className="mt-8 text-center text-sm text-on-surface-variant">
        Already have an account?{" "}
        <Link href={`/login?${params}`} className="font-semibold text-primary-ink hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
