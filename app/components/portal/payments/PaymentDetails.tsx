"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useState } from "react";
import { FaFileAlt, FaFilePdf } from "react-icons/fa";
import { formatDateTime, formatMoney } from "@/lib/format";
import {
  useGetPaymentQuery,
  useRejectPaymentMutation,
  useVerifyPaymentMutation,
} from "@/services/bookingsApi";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { Alert, EmptyState } from "../../ui/States";
import { useToast } from "../../ui/Toast";
import NotesModal from "../NotesModal";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

function Proof({ url }: { url: string | null }) {
  // The link comes from a student, so only open normal web addresses.
  if (!url || !/^https?:\/\//i.test(url)) {
    return (
      <EmptyState
        icon={FaFileAlt}
        title="No proof attached"
        text="Payments recorded at the office have no upload."
      />
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className="group block">
      {/\.pdf$/i.test(url) ? (
        <span className="flex h-60 flex-col items-center justify-center gap-3 rounded-control bg-surface-container font-semibold">
          <FaFilePdf className="text-4xl text-error" aria-hidden /> Open the PDF
        </span>
      ) : (
        <span className="relative block h-96 overflow-hidden rounded-control bg-surface-container">
          <Image src={url} alt="Payment proof" fill unoptimized className="object-contain" />
        </span>
      )}
      <span className="mt-3 block text-center text-sm font-semibold text-primary-ink group-hover:underline">
        Open full size
      </span>
    </a>
  );
}

export default function PaymentDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const toast = useToast();
  const query = useGetPaymentQuery(id);
  const [verify, { isLoading: verifying }] = useVerifyPaymentMutation();
  const [reject] = useRejectPaymentMutation();
  const [rejecting, setRejecting] = useState(false);

  return (
    <QueryView query={query}>
      {(item) => (
        <>
          <PageHeader
            title={`Payment from ${item.student_name}`}
            description={formatMoney(item.amount)}
            back={{ href: `${base}/payments`, label: "Payments" }}
          >
            {item.status === "PENDING" && (
              <>
                <Button variant="outline" disabled={verifying} onClick={() => setRejecting(true)}>
                  Reject
                </Button>
                <Button
                  loading={verifying}
                  onClick={() =>
                    verify({ id })
                      .unwrap()
                      .then(
                        () => toast.success("Payment verified and bed allocated"),
                        toast.error
                      )
                  }
                >
                  Verify payment
                </Button>
              </>
            )}
          </PageHeader>

          {item.status === "PENDING" && Number(item.amount) < Number(item.booking_price) && (
            <Alert tone="warning">
              This is less than the full price of {formatMoney(item.booking_price)}. Verifying it
              still gives the student the bed, with the rest outstanding.
            </Alert>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <SectionCard title="Payment details" action={<Badge>{item.status_display}</Badge>}>
              <Details
                items={[
                  ["Amount", formatMoney(item.amount)],
                  ["Room price", formatMoney(item.booking_price)],
                  ["Method", item.payment_method_display],
                  ["Reference", item.reference_code],
                  ["Student ID", item.student_number],
                  ["Room", `${item.room_code}, ${item.bed_label}`],
                  ["Sent", formatDateTime(item.created_at)],
                  [
                    item.status === "REJECTED" ? "Rejected by" : "Verified by",
                    item.verified_by_email,
                  ],
                ]}
              />
            </SectionCard>
            <SectionCard title="Proof of payment">
              <Proof url={item.receipt_url} />
            </SectionCard>
          </div>

          {rejecting && (
            <NotesModal
              title="Reject this payment?"
              description="The student keeps their bed for now and can upload a new proof."
              label="Reason (the student will see this)"
              action="Reject payment"
              variant="danger"
              onClose={() => setRejecting(false)}
              onSubmit={async (notes) => {
                await reject({ id, notes }).unwrap();
                toast.success("Payment rejected");
              }}
            />
          )}
        </>
      )}
    </QueryView>
  );
}
