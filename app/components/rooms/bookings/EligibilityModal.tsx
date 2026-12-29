"use client";

import { useRouter } from "next/navigation";
import * as Yup from "yup";
import { useCheckEligibilityMutation } from "@/services/bookingsApi";
import type { Room } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import Modal from "../../ui/Modal";

const schema = Yup.object({
  email: Yup.string().email("Enter a valid email").required("Enter your email"),
  gender: Yup.string().required("Select your gender"),
});

export const genderOptions = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
];

/** Checks the room suits the visitor, then sends them to sign in or sign up. */
export default function EligibilityModal({
  room,
  bedId,
  onClose,
}: {
  room: Room;
  bedId: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const [check] = useCheckEligibilityMutation();

  return (
    <Modal
      title="Continue your booking"
      description="We check that this room is right for you before you sign in."
      onClose={onClose}
    >
      <FormikForm
        initialValues={{
          email: "",
          gender: room.gender === "UNASSIGNED" ? "" : room.gender,
        }}
        validationSchema={schema}
        onSubmit={async (values, { setFieldError }) => {
          const email = values.email.trim().toLowerCase();
          const result = await check({
            email,
            gender: values.gender,
            room_id: room.id,
            bed_id: bedId,
          }).unwrap();

          if (!result.eligible) {
            setFieldError("email", result.message);
            return;
          }
          const params = new URLSearchParams({
            email,
            gender: values.gender,
            next: `/rooms/${room.id}/book?bed=${bedId}`,
          });
          router.push(`${result.exists ? "/login" : "/signup"}?${params}`);
        }}
      >
        <FormInput name="email" label="Email" type="email" autoComplete="email" />
        <FormSelect
          name="gender"
          label="Gender"
          placeholder="Select your gender"
          options={genderOptions}
        />
        <SubmitButton className="w-full">Continue</SubmitButton>
      </FormikForm>
    </Modal>
  );
}
