"use client";

import { FaWallet } from "react-icons/fa";
import { brand } from "@/config/brand";
import { formatDate, formatMoney } from "@/lib/format";
import { useGetPaymentsQuery, useGetStudentDashboardQuery } from "@/services/bookingsApi";
import type { Payment } from "@/types/api";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import { Card } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import PageHeader from "../../ui/PageHeader";
import { Alert, EmptyState } from "../../ui/States";
import QueryView from "../QueryView";
import BookingStatus from "./BookingStatus";
import PayForBooking from "./PayForBooking";

const columns: Column<Payment>[] = [
  { header: "Amount", cell: (row) => formatMoney(row.amount) },
  { header: "Method", cell: (row) => row.payment_method_display },
  { header: "Reference", cell: (row) => row.reference_code || "-" },
  { header: "Sent", cell: (row) => formatDate(row.created_at) },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

export default function StudentPayments() {
  const query = useGetStudentDashboardQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: payments = [] } = useGetPaymentsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  return (
    <>
      <PageHeader title="Payments" description="Pay for your bed and track what you have paid." />
      <QueryView query={query}>
        {({ booking }) => {
          if (!booking) {
            return (
              <Card>
                <EmptyState
                  icon={FaWallet}
                  title="Nothing to pay"
                  text="Book a room first and your payment details will appear here."
                  action={<LinkButton href="/rooms">Find a room</LinkButton>}
                />
              </Card>
            );
          }
          const { balance, amount_paid, total_amount } = booking.payment_summary;
          return (
            <>
              <BookingStatus booking={booking} />
              {booking.status === "PENDING_PAYMENT" && (
                <PayForBooking
                  key={`${booking.id}-${booking.payment_proofs.length}`}
                  booking={booking}
                />
              )}
              {booking.status === "CONFIRMED" && Number(balance) > 0 && (
                <Alert tone="warning">
                  You have paid {formatMoney(amount_paid)} of {formatMoney(total_amount)}. Pay the
                  remaining {formatMoney(balance)} at the hostel office, or call{" "}
                  {brand.contact.phone}.
                </Alert>
              )}
            </>
          );
        }}
      </QueryView>
      {payments.length > 0 && (
        <>
          <h2 className="text-lg font-bold">Payment history</h2>
          <DataTable columns={columns} rows={payments} />
        </>
      )}
    </>
  );
}
