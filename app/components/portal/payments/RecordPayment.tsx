"use client";

import * as Yup from "yup";
import { brand } from "@/config/brand";
import { formatMoney } from "@/lib/format";
import {
  useConfirmBookingMutation,
  useGetBookingsQuery,
  useRecordPaymentMutation,
} from "@/services/bookingsApi";
import type { PaymentMethod } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import Modal from "../../ui/Modal";
import { useToast } from "../../ui/Toast";
import { paymentMethods } from "./paymentMethods";

const schema = Yup.object({
  booking: Yup.string().required("Choose a booking"),
  amount: Yup.number()
    .typeError("Enter an amount")
    .positive("Enter an amount above zero")
    .required("Enter an amount"),
});

/** For money received at the office. It is saved as already verified. */
export default function RecordPayment({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const { data = [], isLoading } = useGetBookingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [record] = useRecordPaymentMutation();
  const [confirm] = useConfirmBookingMutation();

  // Bookings with an uploaded proof are handled by verifying that proof.
  const bookings = data.filter(
    (item) =>
      item.status === "PENDING_PAYMENT" ||
      (item.status === "CONFIRMED" && Number(item.payment_summary.balance) > 0)
  );

  return (
    <Modal
      title="Record a payment"
      description="For money received at the office. If the student's bed is only on hold, this also confirms it."
      onClose={onClose}
    >
      <FormikForm
        initialValues={{
          booking: "",
          amount: "",
          payment_method: "CASH" as PaymentMethod,
          reference_code: "",
        }}
        validationSchema={schema}
        onSubmit={async (values) => {
          const id = Number(values.booking);
          const onHold =
            bookings.find((item) => item.id === id)?.status === "PENDING_PAYMENT";
          await record({
            booking: id,
            amount: Number(values.amount),
            payment_method: values.payment_method,
            reference_code: values.reference_code,
          }).unwrap();
          // Close first: the money is saved, so it must not be sent twice.
          onClose();
          if (onHold) {
            try {
              await confirm({ id }).unwrap();
            } catch (error) {
              toast.error(error);
              return;
            }
          }
          toast.success(onHold ? "Payment recorded and bed confirmed" : "Payment recorded");
        }}
      >
        <FormSelect
          name="booking"
          label="Booking"
          placeholder={
            isLoading
              ? "Loading..."
              : bookings.length
                ? "Select a booking"
                : "No bookings owe money"
          }
          options={bookings.map((item) => ({
            value: item.id,
            label: `${item.student_name}, ${item.room_code} (owes ${formatMoney(item.payment_summary.balance)})`,
          }))}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput
            name="amount"
            label={`Amount (${brand.currency.symbol})`}
            type="number"
            min={0}
            step="any"
          />
          <FormSelect name="payment_method" label="Method" options={paymentMethods} />
        </div>
        <FormInput name="reference_code" label="Reference (optional)" />
        <SubmitButton className="w-full">Record payment</SubmitButton>
      </FormikForm>
    </Modal>
  );
}
