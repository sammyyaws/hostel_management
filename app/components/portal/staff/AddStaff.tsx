"use client";

import { useState } from "react";
import { useCreateStaffMutation } from "@/services/adminApi";
import type { Staff } from "@/types/api";
import { LinkButton } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { Alert } from "../../ui/States";
import StaffForm from "./StaffForm";

const back = { href: "/admin/settings", label: "Staff" };

export default function AddStaff() {
  const [create] = useCreateStaffMutation();
  const [created, setCreated] = useState<Staff | null>(null);

  if (created) {
    return (
      <>
        <PageHeader title={`${created.full_name} has been added`} back={back} />
        <SectionCard title="Sign-in details" className="max-w-2xl">
          <Details
            items={[
              ["Email", created.email],
              [
                "Temporary password",
                <code key="password" className="select-all text-base">
                  {created.temporary_password}
                </code>,
              ],
            ]}
          />
          <div className="mt-6 space-y-5">
            <Alert tone="warning">
              Copy this password now, because it is not shown again. Ask them to change it with
              &ldquo;Forgot password?&rdquo; on the sign-in page.
            </Alert>
            <LinkButton href={back.href}>Done</LinkButton>
          </div>
        </SectionCard>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Add staff"
        description="We create a temporary password for you to pass on."
        back={back}
      />
      <SectionCard title="Staff details" className="max-w-3xl">
        <StaffForm
          onSave={async (values) => {
            setCreated(await create(values).unwrap());
          }}
        />
      </SectionCard>
    </>
  );
}
