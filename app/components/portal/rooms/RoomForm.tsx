"use client";

import * as Yup from "yup";
import { brand } from "@/config/brand";
import type { Room, RoomInput } from "@/types/api";
import FormCheckbox from "../../form/FormCheckbox";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import UploadField from "../../form/UploadField";
import { SectionCard } from "../../ui/Card";

const schema = Yup.object({
  room_code: Yup.string().trim().required("Enter the room name or number"),
  block: Yup.string().trim().required("Enter the block"),
  floor: Yup.string().trim().required("Enter the floor"),
  room_type_name: Yup.string().trim().required("Enter the room type"),
  price: Yup.number()
    .typeError("Enter a price")
    .min(0, "Price cannot be negative")
    .required("Enter a price"),
  capacity: Yup.number()
    .typeError("Enter the number of beds")
    .integer("Use a whole number")
    .min(1, "At least 1 bed")
    .max(20, "At most 20 beds")
    .required("Enter the number of beds"),
  bedroom_photos: Yup.array().when("published", {
    is: true,
    then: (field) => field.min(1, "Add a bedroom photo before showing this room to students"),
  }),
  published: Yup.boolean(),
});

const images = "image/jpeg,image/png,image/webp";

export default function RoomForm({
  room,
  onSave,
}: {
  room?: Room;
  onSave: (values: RoomInput) => Promise<void>;
}) {
  return (
    <FormikForm
      className="space-y-6"
      initialValues={{
        room_code: room?.room_code ?? "",
        block: room?.block ?? "",
        floor: room?.floor ?? "",
        room_type_name: room?.room_type_name ?? "",
        gender: room?.gender ?? ("UNASSIGNED" as Room["gender"]),
        price: room ? String(Number(room.price)) : "",
        capacity: room ? String(room.capacity) : "",
        bedroom_photos: room?.bedroom_photos ?? [],
        kitchen_photos: room?.kitchen_photos ?? [],
        washroom_photos: room?.washroom_photos ?? [],
        room_video: room?.room_video ?? "",
        published: room?.published ?? true,
      }}
      validationSchema={schema}
      onSubmit={(values) =>
        onSave({
          ...values,
          price: Number(values.price),
          capacity: Number(values.capacity),
          room_video: values.room_video || null,
        })
      }
    >
      <SectionCard title="Room details">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput name="room_code" label="Room name or number" placeholder="A102" />
          <FormInput name="room_type_name" label="Room type" placeholder="4 in 1" />
          <FormInput name="block" label="Block" placeholder="Block A" />
          <FormInput name="floor" label="Floor" placeholder="First floor" />
          <FormInput
            name="price"
            label={`Price per bed (${brand.currency.symbol})`}
            type="number"
            min={0}
            step="any"
          />
          <FormInput name="capacity" label="Number of beds" type="number" min={1} max={20} />
          <FormSelect
            name="gender"
            label="Who can book"
            hint="Students of the other gender cannot book this room."
            options={[
              { value: "UNASSIGNED", label: "All students" },
              { value: "MALE", label: "Male students" },
              { value: "FEMALE", label: "Female students" },
            ]}
          />
        </div>
      </SectionCard>

      <SectionCard title="Photos and video">
        <div className="space-y-7">
          <UploadField
            multiple
            name="bedroom_photos"
            label="Bedroom photos"
            hint="The first photo is the cover."
            accept={images}
          />
          <UploadField multiple name="kitchen_photos" label="Kitchen photos" accept={images} />
          <UploadField multiple name="washroom_photos" label="Washroom photos" accept={images} />
          <UploadField
            name="room_video"
            label="Room tour video (optional)"
            hint="MP4, WebM or MOV"
            accept="video/mp4,video/webm,video/quicktime"
          />
        </div>
      </SectionCard>

      <SectionCard title="Visibility">
        <FormCheckbox name="published" label="Show this room to students" />
      </SectionCard>

      <SubmitButton size="lg">{room ? "Save changes" : "Add room"}</SubmitButton>
    </FormikForm>
  );
}
