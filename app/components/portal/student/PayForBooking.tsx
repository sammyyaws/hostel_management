"use client";

import { useState } from "react";
import * as Yup from "yup";
import { brand } from "@/config/brand";
import { formatMoney } from "@/lib/format";
import {
  useCancelBookingMutation,
  useSubmitPaymentProofMutation,
} from "@/services/bookingsApi";
import type { Booking, PaymentMethod } from "@/types/api";
import FormInput from "../../form/FormInput";
import FormSelect from "../../form/FormSelect";
import FormikForm from "../../form/FormikForm";
import SubmitButton from "../../form/SubmitButton";
import UploadField from "../../form/UploadField";
import { Button } from "../../ui/Button";
import { SectionCard } from "../../ui/Card";
import { useToast } from "../../ui/Toast";
import ConfirmModal from "../ConfirmModal";
import { paymentMethods } from "../payments/paymentMethods";

const schema = Yup.object({
  file_url: Yup.string().required("Add a photo or PDF of your payment"),
  amount: Yup.number()
    .typeError("Enter the amount you paid")
    .positive("Enter an amount above zero")
    .required("Enter the amount you paid"),
});

function HowToPay() {
  return (
    <SectionCard title="How to pay">
      {brand.paymentAccounts.length ? (
        <ul className="space-y-4">
          {brand.paymentAccounts.map((account) => (
            <li
              key={account.label + account.number}
              className="rounded-control bg-primary-fixed p-4"
            >
              <p className="text-sm font-semibold">{account.label}</p>
              <p className="mt-1 select-all text-xl font-extrabold tracking-wide">
                {account.number}
              </p>
              <p className="text-sm text-on-surface-variant">{account.accountName}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-6">
          Ask the hostel office where to pay. Call <strong>{brand.contact.phone}</strong> or email{" "}
          <strong className="break-words">{brand.contact.email}</strong>.
        </p>
      )}
    </SectionCard>
  );
}

export default function PayForBooking({ booking }: { booking: Booking }) {
  const toast = useToast();
  const [submitProof] = useSubmitPaymentProofMutation();
  const [cancel] = useCancelBookingMutation();
  const [confirming, setConfirming] = useState(false);
  const { balance } = booking.payment_summary;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
      <SectionCard
        title="Upload your payment"
        description={`${booking.room_code}, ${booking.bed_label}: ${formatMoney(balance)} to pay`}
      >
        <FormikForm
          initialValues={{
            file_url: "",
            amount: String(Number(balance)),
            payment_method: "MOBILE_MONEY" as PaymentMethod,
            reference_code: "",
          }}
          validationSchema={schema}
          onSubmit={async (values) => {
            await submitProof({
              ...values,
              id: booking.id,
              amount: Number(values.amount),
            }).unwrap();
            toast.success("Payment sent to the hostel to check");
          }}
        >
          <UploadField
            name="file_url"
            label="Proof of payment"
            hint="A screenshot, photo or PDF showing the amount and reference."
            accept="image/jpeg,image/png,image/webp,application/pdf"
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormInput
              name="amount"
              label={`Amount paid (${brand.currency.symbol})`}
              type="number"
              min={0}
              step="any"
            />
            <FormSelect name="payment_method" label="Paid with" options={paymentMethods} />
          </div>
          <FormInput name="reference_code" label="Transaction reference (optional)" />
          <SubmitButton className="w-full" size="lg">
            Send payment
          </SubmitButton>
        </FormikForm>
      </SectionCard>

      <div className="space-y-6">
        <HowToPay />
        <Button variant="outline" className="w-full" onClick={() => setConfirming(true)}>
          Cancel this booking
        </Button>
      </div>

      {confirming && (
        <ConfirmModal
          title="Cancel this booking?"
          description="Your bed will be released and someone else can book it."
          action="Cancel booking"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await cancel(booking.id).unwrap();
            toast.success("Booking cancelled");
          }}
        />
      )}
    </div>
  );
}
