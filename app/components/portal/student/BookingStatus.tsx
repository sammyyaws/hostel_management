"use client";

import { usePathname } from "next/navigation";
import { FaCheck } from "react-icons/fa";
import { formatDateTime } from "@/lib/format";
import type { Booking } from "@/types/api";
import { LinkButton } from "../../ui/Button";
import { Card } from "../../ui/Card";

const steps = ["Bed held", "Payment sent", "Confirmed"];
const progress: Partial<Record<Booking["status"], number>> = {
  PENDING_PAYMENT: 1,
  PAYMENT_PROOF_SUBMITTED: 2,
  CONFIRMED: 3,
};

/** Shows where a booking has got to and what the student should do next. */
export default function BookingStatus({ booking }: { booking: Booking }) {
  const onPayments = usePathname().startsWith("/students/payments");
  const done = progress[booking.status];
  if (!done) return null;

  const lastProof = [...booking.payment_proofs].sort((a, b) => b.id - a.id)[0];
  const rejected = done === 1 && lastProof?.status_display === "Rejected";
  const text = [
    `Pay and upload your proof before ${formatDateTime(booking.expires_at)}, or the bed will be released.`,
    "The hostel is checking your payment. We will notify you when it is done.",
    `${booking.bed_label} in ${booking.room_code} is yours.`,
  ][done - 1];

  return (
    <Card className="p-5 sm:p-6">
      <ol className="flex items-start">
        {steps.map((step, index) => (
          <li key={step} className="relative flex flex-1 flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span
                aria-hidden
                className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${
                  index < done ? "bg-primary" : "bg-outline-variant"
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                index < done
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {index < done ? <FaCheck aria-hidden /> : index + 1}
            </span>
            <span className="text-xs font-semibold sm:text-sm">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-col gap-4 border-t border-outline-variant pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          {rejected && (
            <p className="mb-1 font-bold text-error">
              Your last proof was not accepted
              {lastProof.review_notes ? `: ${lastProof.review_notes}` : "."}
            </p>
          )}
          <p>{text}</p>
        </div>
        {done === 1 && !onPayments && (
          <LinkButton href="/students/payments" className="shrink-0">
            Upload payment
          </LinkButton>
        )}
      </div>
    </Card>
  );
}
