"use client";

import { useField } from "formik";
import { formatMoney } from "@/lib/format";
import { useGetRoomsQuery } from "@/services/roomsApi";
import type { Gender } from "@/types/api";
import FormSelect from "../../form/FormSelect";

/** Free beds the student is allowed to have. */
export default function BedSelect({
  gender,
  waiting = false,
}: {
  gender?: Gender | null;
  /** True while the student's gender is still loading. */
  waiting?: boolean;
}) {
  const { data: rooms = [], isLoading: loadingRooms } = useGetRoomsQuery();
  const isLoading = loadingRooms || waiting;
  const [field] = useField<string>("bed");

  const options = (isLoading ? [] : rooms)
    .filter(
      (room) =>
        room.status_display !== "Maintenance" &&
        (!gender || room.gender === "UNASSIGNED" || room.gender === gender)
    )
    .flatMap((room) =>
      room.beds
        .filter((bed) => bed.availability === "Available")
        .map((bed) => ({
          value: String(bed.id),
          label: `${room.room_code}, ${bed.bed_label} (${formatMoney(room.price)})`,
        }))
    );
  const unsuitable =
    field.value && !isLoading && !options.some((option) => option.value === field.value);

  return (
    <FormSelect
      name="bed"
      label="Bed"
      placeholder={isLoading ? "Loading beds..." : options.length ? "Select a bed" : "No free beds"}
      hint={unsuitable ? "That bed does not suit this student. Choose another." : undefined}
      options={options}
    />
  );
}
