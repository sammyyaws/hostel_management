"use client";

import { useParams, useRouter } from "next/navigation";
import * as Yup from "yup";
import { today } from "@/lib/format";
import {
  useGetAllocationQuery,
  useGetResidentsQuery,
  useReallocateMutation,
} from "@/services/bookingsApi";
import FormDateInput from "../../form/FormDateInput";
import FormTextarea from "../../form/FormTextarea";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import { SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";
import BedSelect from "./BedSelect";

const schema = Yup.object({
  bed: Yup.string().required("Choose a bed"),
  effective_date: Yup.string().required("Choose a date"),
});

export default function ReallocateBed() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const query = useGetAllocationQuery(id);
  const { data: residents, isLoading: loadingResidents } = useGetResidentsQuery();
  const [reallocate] = useReallocateMutation();

  return (
    <QueryView query={query}>
      {(item) => (
        <>
          <PageHeader
            title={`Move ${item.student_name}`}
            description={`Currently in ${item.room_code}, ${item.bed_label}`}
            back={{ href: `${base}/allocations/${id}`, label: "Allocation details" }}
          />
          <SectionCard title="New bed" className="max-w-3xl">
            <FormikForm
              initialValues={{ bed: "", effective_date: today(), notes: "" }}
              validationSchema={schema}
              onSubmit={async ({ bed, ...values }) => {
                const moved = await reallocate({ id, bed: Number(bed), ...values }).unwrap();
                toast.success(`${moved.student_name} moved to ${moved.room_code}, ${moved.bed_label}`);
                router.push(`${base}/allocations/${moved.id}`);
              }}
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <BedSelect
                  waiting={loadingResidents}
                  gender={
                    residents?.find((person) => person.student_number === item.student_number)
                      ?.gender
                  }
                />
                <FormDateInput name="effective_date" label="Move date" />
              </div>
              <FormTextarea name="notes" label="Reason (optional)" rows={3} />
              <SubmitButton>Move student</SubmitButton>
            </FormikForm>
          </SectionCard>
        </>
      )}
    </QueryView>
  );
}
