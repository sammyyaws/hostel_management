"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import * as Yup from "yup";
import { formatDateTime, humanise } from "@/lib/format";
import { useCreateReportMutation, useGetReportsQuery } from "@/services/adminApi";
import type { Report, ReportType } from "@/types/api";
import FormDateInput from "../../form/FormDateInput";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import { Button } from "../../ui/Button";
import DataTable, { type Column } from "../../ui/DataTable";
import Modal from "../../ui/Modal";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";

const columns: Column<Report>[] = [
  { header: "Report", cell: (row) => row.title },
  { header: "Type", cell: (row) => humanise(row.report_type) },
  { header: "Period", cell: (row) => row.period },
  { header: "Created", cell: (row) => formatDateTime(row.generated_at) },
];

const types: ReportType[] = ["OCCUPANCY", "FINANCIAL", "RESIDENTS", "COMPLAINTS"];

function CreateReport({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [create] = useCreateReportMutation();

  return (
    <Modal
      title="New report"
      description="Saves the figures as they are now, so the report does not change later."
      onClose={onClose}
    >
      <FormikForm
        initialValues={{ title: "", report_type: types[0], start_date: "", end_date: "" }}
        validationSchema={Yup.object({
          title: Yup.string().trim().required("Name the report"),
        })}
        onSubmit={async ({ start_date, end_date, ...values }) => {
          const report = await create({
            ...values,
            ...(start_date && { start_date }),
            ...(end_date && { end_date }),
          }).unwrap();
          router.push(`/admin/reports/${report.id}`);
        }}
      >
        <FormInput name="title" label="Name" placeholder="September occupancy" />
        <FormSelect
          name="report_type"
          label="Type"
          options={types.map((value) => ({ value, label: humanise(value) }))}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormDateInput name="start_date" label="From (optional)" />
          <FormDateInput name="end_date" label="To (optional)" />
        </div>
        <SubmitButton className="w-full">Create report</SubmitButton>
      </FormikForm>
    </Modal>
  );
}

export default function ReportList() {
  const query = useGetReportsQuery();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader title="Reports" description="Saved figures you can look back on or export.">
        <Button onClick={() => setCreating(true)}>New report</Button>
      </PageHeader>
      <QueryView query={query}>
        {(rows) => (
          <DataTable
            columns={columns}
            rows={rows}
            href={(row) => `/admin/reports/${row.id}`}
            empty="No reports yet"
            emptyText="Create one to save today's occupancy, payments, residents or complaints."
          />
        )}
      </QueryView>
      {creating && <CreateReport onClose={() => setCreating(false)} />}
    </>
  );
}
