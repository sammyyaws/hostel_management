"use client";

import { useFormikContext } from "formik";
import { useRouter, useSearchParams } from "next/navigation";
import * as Yup from "yup";
import { today } from "@/lib/format";
import { useCreateAllocationMutation } from "@/services/bookingsApi";
import type { StudentLookup } from "@/types/api";
import FormDateInput from "../../form/FormDateInput";
import FormTextarea from "../../form/FormTextarea";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import { SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import { usePortalBase } from "../usePortalBase";
import BedSelect from "./BedSelect";
import StudentPicker from "./StudentPicker";

type Values = {
  student: StudentLookup | null;
  bed: string;
  start_date: string;
  notes: string;
};

const schema = Yup.object({
  student: Yup.mixed().required("Choose a student"),
  bed: Yup.string().required("Choose a bed"),
  start_date: Yup.string().required("Choose a date"),
});

function Fields() {
  const { values } = useFormikContext<Values>();
  return (
    <>
      <StudentPicker />
      <div className="grid gap-5 sm:grid-cols-2">
        <BedSelect gender={values.student?.gender} />
        <FormDateInput name="start_date" label="Start date" />
      </div>
      <FormTextarea name="notes" label="Notes (optional)" rows={3} />
      <SubmitButton>Allocate bed</SubmitButton>
    </>
  );
}

export default function CreateAllocation() {
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const bed = useSearchParams().get("bed") ?? "";
  const [create] = useCreateAllocationMutation();

  return (
    <>
      <PageHeader
        title="New allocation"
        description="For students who arrange a bed at the office. Record their payment separately."
        back={{ href: `${base}/allocations`, label: "Allocations" }}
      />
      <SectionCard title="Allocation details" className="max-w-3xl">
        <FormikForm<Values>
          initialValues={{ student: null, bed, start_date: today(), notes: "" }}
          validationSchema={schema}
          onSubmit={async ({ student, bed: bedId, start_date, notes }) => {
            if (!student) return;
            const result = await create({
              student: student.id,
              bed: Number(bedId),
              start_date,
              notes,
            }).unwrap();
            toast.success(
              `${result.student_name} now has ${result.room_code}, ${result.bed_label}`
            );
            router.push(`${base}/allocations/${result.id}`);
          }}
        >
          <Fields />
        </FormikForm>
      </SectionCard>
    </>
  );
}
