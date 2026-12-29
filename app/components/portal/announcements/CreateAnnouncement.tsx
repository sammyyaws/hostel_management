"use client";

import { useFormikContext } from "formik";
import { useRouter } from "next/navigation";
import * as Yup from "yup";
import { useCreateAnnouncementMutation } from "@/services/communityApi";
import { useGetRoomsQuery } from "@/services/roomsApi";
import type { Audience } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormTextarea from "../../form/FormTextarea";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import { SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import { usePortalBase } from "../usePortalBase";

type Values = {
  title: string;
  message: string;
  audience: Audience;
  block: string;
  when: "now" | "later" | "draft";
  published_at: string;
};

const schema = Yup.object({
  title: Yup.string().trim().required("Enter a title"),
  message: Yup.string().trim().required("Write the message"),
  published_at: Yup.string().when("when", {
    is: "later",
    then: (field) => field.required("Choose a date and time"),
  }),
});

const labels = {
  now: ["Publish", "Announcement published"],
  later: ["Schedule", "Announcement scheduled"],
  draft: ["Save draft", "Draft saved"],
};

function Fields() {
  const { values } = useFormikContext<Values>();
  const { data: rooms = [] } = useGetRoomsQuery();
  const blocks = [...new Set(rooms.map((room) => room.block ?? ""))].filter(Boolean).sort();

  return (
    <>
      <FormInput name="title" label="Title" placeholder="Water maintenance on Friday" />
      <FormTextarea name="message" label="Message" rows={7} />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormSelect
          name="audience"
          label="Who should see it"
          options={[
            { value: "RESIDENTS", label: "Residents" },
            { value: "ALL", label: "Everyone" },
            { value: "STAFF", label: "Staff" },
            { value: "PORTERS", label: "Porters" },
            { value: "ADMIN", label: "Managers" },
          ]}
        />
        {values.audience === "RESIDENTS" && (
          <FormSelect
            name="block"
            label="Block"
            placeholder="All blocks"
            options={blocks.map((block) => ({ value: block, label: block }))}
          />
        )}
        <FormSelect
          name="when"
          label="When"
          options={[
            { value: "now", label: "Publish now" },
            { value: "later", label: "Schedule for later" },
            { value: "draft", label: "Save as draft" },
          ]}
        />
        {values.when === "later" && (
          <FormInput name="published_at" label="Date and time" type="datetime-local" />
        )}
      </div>
      <SubmitButton>{labels[values.when][0]}</SubmitButton>
    </>
  );
}

export default function CreateAnnouncement() {
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const [create] = useCreateAnnouncementMutation();

  return (
    <>
      <PageHeader
        title="New announcement"
        back={{ href: `${base}/announcements`, label: "Announcements" }}
      />
      <SectionCard title="Your message" className="max-w-3xl">
        <FormikForm<Values>
          initialValues={{
            title: "",
            message: "",
            audience: "RESIDENTS",
            block: "",
            when: "now",
            published_at: "",
          }}
          validationSchema={schema}
          onSubmit={async ({ when, published_at, block, ...values }) => {
            await create({
              ...values,
              block: values.audience === "RESIDENTS" && block ? block : null,
              publish_now: when === "now",
              published_at: when === "later" ? new Date(published_at).toISOString() : null,
            }).unwrap();
            toast.success(labels[when][1]);
            router.push(`${base}/announcements`);
          }}
        >
          <Fields />
        </FormikForm>
      </SectionCard>
    </>
  );
}
