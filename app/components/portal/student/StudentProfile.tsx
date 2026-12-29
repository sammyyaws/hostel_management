"use client";

import * as Yup from "yup";
import { humanise } from "@/lib/format";
import { useGetProfileQuery, useUpdateProfileMutation } from "@/services/authApi";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { Alert } from "../../ui/States";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";

const schema = Yup.object({
  full_name: Yup.string().trim().required("Enter your name"),
  phone: Yup.string().trim().required("Enter your phone number"),
});

export default function StudentProfile() {
  const toast = useToast();
  const query = useGetProfileQuery();
  const [update] = useUpdateProfileMutation();

  return (
    <>
      <PageHeader title="Profile" description="Keep your details up to date." />
      <QueryView query={query}>
        {(profile) => (
          <>
            {!profile.is_profile_complete && (
              <Alert tone="info">
                Add your programme and year of study to complete your profile.
              </Alert>
            )}
            <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
              <SectionCard title="Your details">
                <FormikForm
                  initialValues={{
                    full_name: profile.full_name,
                    phone: profile.phone ?? "",
                    program: profile.program ?? "",
                    year_of_study: String(profile.year_of_study ?? ""),
                    emergency_contact: profile.emergency_contact ?? "",
                  }}
                  validationSchema={schema}
                  onSubmit={async (values) => {
                    await update({
                      ...values,
                      year_of_study: Number(values.year_of_study) || null,
                    }).unwrap();
                    toast.success("Profile saved");
                  }}
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormInput name="full_name" label="Full name" autoComplete="name" />
                    <FormInput name="phone" label="Phone number" type="tel" autoComplete="tel" />
                    <FormInput
                      name="program"
                      label="Programme"
                      placeholder="BSc Computer Science"
                    />
                    <FormSelect
                      name="year_of_study"
                      label="Year of study"
                      placeholder="Select"
                      options={[1, 2, 3, 4, 5, 6, 7, 8].map((year) => ({
                        value: year,
                        label: `Year ${year}`,
                      }))}
                    />
                  </div>
                  <FormInput
                    name="emergency_contact"
                    label="Emergency contact"
                    placeholder="Name and phone number"
                  />
                  <SubmitButton>Save changes</SubmitButton>
                </FormikForm>
              </SectionCard>
              <SectionCard
                title="Account"
                description="Contact the hostel office if any of these are wrong."
              >
                <Details
                  items={[
                    ["Student ID", profile.student_id],
                    ["Gender", profile.gender && humanise(profile.gender)],
                    ["Email", profile.email],
                  ]}
                />
              </SectionCard>
            </div>
          </>
        )}
      </QueryView>
    </>
  );
}
