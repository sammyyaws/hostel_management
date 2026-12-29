"use client";

import { useState } from "react";
import * as Yup from "yup";
import { formatDate } from "@/lib/format";
import { useGetStudentDashboardQuery } from "@/services/bookingsApi";
import { useCreateComplaintMutation, useGetComplaintsQuery } from "@/services/communityApi";
import type { Priority } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormTextarea from "../../form/FormTextarea";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import Modal from "../../ui/Modal";
import PageHeader from "../../ui/PageHeader";
import { Alert, EmptyState } from "../../ui/States";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";

const categories = [
  "Plumbing",
  "Electrical",
  "Furniture",
  "Cleaning",
  "Internet",
  "Noise",
  "Security",
  "Other",
];

const schema = Yup.object({
  title: Yup.string().trim().max(200, "Keep it under 200 characters").required("Give it a short title"),
  category: Yup.string().required("Choose a category"),
  description: Yup.string().trim().required("Tell us what happened"),
});

function NewComplaint({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [create] = useCreateComplaintMutation();

  return (
    <Modal title="Report a problem" onClose={onClose}>
      <FormikForm
        initialValues={{
          title: "",
          category: "",
          description: "",
          priority: "MEDIUM" as Priority,
        }}
        validationSchema={schema}
        onSubmit={async (values) => {
          await create(values).unwrap();
          toast.success("Sent. We will notify you when it changes.");
          onClose();
        }}
      >
        <FormInput name="title" label="What is the problem?" placeholder="Leaking tap" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormSelect
            name="category"
            label="Category"
            placeholder="Select"
            options={categories.map((value) => ({ value, label: value }))}
          />
          <FormSelect
            name="priority"
            label="How urgent is it?"
            options={[
              { value: "LOW", label: "Low" },
              { value: "MEDIUM", label: "Medium" },
              { value: "HIGH", label: "High" },
              { value: "URGENT", label: "Urgent" },
            ]}
          />
        </div>
        <FormTextarea name="description" label="Details" rows={5} />
        <SubmitButton className="w-full">Send</SubmitButton>
      </FormikForm>
    </Modal>
  );
}

export default function StudentComplaints() {
  const query = useGetComplaintsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: dashboard } = useGetStudentDashboardQuery();
  const [creating, setCreating] = useState(false);
  const isResident = dashboard?.accommodation?.status_display === "Active";

  return (
    <>
      <PageHeader title="Complaints" description="Report a problem and follow what happens.">
        <Button disabled={!isResident} onClick={() => setCreating(true)}>
          Report a problem
        </Button>
      </PageHeader>
      {dashboard && !isResident && (
        <Alert tone="info">You can report problems once your room is confirmed.</Alert>
      )}
      <QueryView query={query}>
        {(items) =>
          items.length ? (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.id}>
                  <Card className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-bold">{item.title}</h2>
                        <p className="mt-1 text-xs text-on-surface-variant">
                          {item.category}, sent {formatDate(item.created_at)}
                          {item.resolved_at && `, resolved ${formatDate(item.resolved_at)}`}
                        </p>
                      </div>
                      <Badge>{item.status_display}</Badge>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-on-surface-variant">
                      {item.description}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <EmptyState title="No complaints" text="Problems you report will show here." />
            </Card>
          )
        }
      </QueryView>
      {creating && <NewComplaint onClose={() => setCreating(false)} />}
    </>
  );
}
