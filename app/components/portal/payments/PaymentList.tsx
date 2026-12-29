"use client";

import { useState } from "react";
import { FaCheckCircle, FaClock, FaTimesCircle, FaWallet } from "react-icons/fa";
import { downloadCsv } from "@/lib/csv";
import { formatDate, formatMoney, today } from "@/lib/format";
import { useGetPaymentStatsQuery, useGetPaymentsQuery } from "@/services/bookingsApi";
import type { Payment } from "@/types/api";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { StatCard, StatGrid } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";
import RecordPayment from "./RecordPayment";

const columns: Column<Payment>[] = [
  { header: "Student", cell: (row) => row.student_name },
  { header: "Room", cell: (row) => `${row.room_code}, ${row.bed_label}` },
  { header: "Amount", cell: (row) => <strong>{formatMoney(row.amount)}</strong> },
  { header: "Method", cell: (row) => row.payment_method_display },
  { header: "Date", cell: (row) => formatDate(row.created_at) },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

const exportPayments = (rows: Payment[]) =>
  downloadCsv(
    `payments-${today()}.csv`,
    ["ID", "Student", "Student ID", "Room", "Bed", "Amount", "Method", "Reference", "Status", "Date"],
    rows.map((row) => [
      row.id,
      row.student_name,
      row.student_number,
      row.room_code,
      row.bed_label,
      row.amount,
      row.payment_method_display,
      row.reference_code,
      row.status_display,
      row.created_at.slice(0, 10),
    ])
  );

export default function PaymentList() {
  const base = usePortalBase();
  const query = useGetPaymentsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: stats } = useGetPaymentStatsQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);

  const rows = (query.data ?? []).filter(
    (row) =>
      matches(search, row.student_name, row.student_number, row.reference_code, row.room_code) &&
      (!status || row.status_display === status)
  );

  return (
    <>
      <PageHeader title="Payments" description="Check payment proofs and record office payments.">
        <Button variant="outline" disabled={!rows.length} onClick={() => exportPayments(rows)}>
          Export
        </Button>
        <Button onClick={() => setRecording(true)}>Record payment</Button>
      </PageHeader>
      <QueryView query={query}>
        {(all) => (
          <>
            {stats && (
              <StatGrid>
                <StatCard
                  label="Received"
                  value={formatMoney(stats.verified_amount)}
                  icon={FaWallet}
                />
                <StatCard
                  label="To verify"
                  value={stats.pending_count}
                  hint={formatMoney(stats.pending_amount)}
                  icon={FaClock}
                />
                <StatCard label="Confirmed" value={stats.verified_count} icon={FaCheckCircle} />
                <StatCard label="Rejected" value={stats.rejected_count} icon={FaTimesCircle} />
              </StatGrid>
            )}
            <Filters
              search={search}
              onSearch={setSearch}
              placeholder="Search by student, room or reference"
              selects={[
                {
                  label: "Any status",
                  value: status,
                  onChange: setStatus,
                  options: ["Pending", "Confirmed", "Rejected"],
                },
              ]}
            />
            <DataTable
              columns={columns}
              rows={rows}
              href={(row) => `${base}/payments/${row.id}`}
              empty={all.length ? "No payments match" : "No payments yet"}
              emptyText={
                all.length
                  ? "Try a different search."
                  : "Payment proofs from students will appear here for you to check."
              }
            />
          </>
        )}
      </QueryView>
      {recording && <RecordPayment onClose={() => setRecording(false)} />}
    </>
  );
}
