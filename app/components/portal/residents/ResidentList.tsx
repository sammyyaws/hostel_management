"use client";

import { useState } from "react";
import { FaCheckCircle, FaExclamationCircle, FaSignOutAlt, FaUsers } from "react-icons/fa";
import { formatDate, formatMoney } from "@/lib/format";
import { useGetResidentStatsQuery, useGetResidentsQuery } from "@/services/bookingsApi";
import type { Resident } from "@/types/api";
import Badge from "../../ui/Badge";
import { StatCard, StatGrid } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

const columns: Column<Resident>[] = [
  { header: "Resident", cell: (row) => row.full_name },
  { header: "Student ID", cell: (row) => row.student_number },
  {
    header: "Room",
    cell: (row) =>
      row.allocation ? `${row.allocation.room_code}, ${row.allocation.bed_label}` : "-",
  },
  { header: "Checked in", cell: (row) => formatDate(row.check_in_date) },
  { header: "Owes", cell: (row) => (row.payment ? formatMoney(row.payment.balance) : "-") },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

export default function ResidentList() {
  const base = usePortalBase();
  const query = useGetResidentsQuery();
  const { data: stats } = useGetResidentStatsQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [payment, setPayment] = useState("");

  return (
    <>
      <PageHeader title="Residents" description="Everyone who lives or has lived here." />
      <QueryView query={query}>
        {(rows) => (
          <>
            {stats && (
              <StatGrid>
                <StatCard label="Active" value={stats.active} icon={FaCheckCircle} />
                <StatCard
                  label="Owing money"
                  value={stats.outstanding_payments}
                  icon={FaExclamationCircle}
                />
                <StatCard label="Checked out" value={stats.checked_out} icon={FaSignOutAlt} />
                <StatCard label="All time" value={stats.total} icon={FaUsers} />
              </StatGrid>
            )}
            <Filters
              search={search}
              onSearch={setSearch}
              placeholder="Search by name, student ID or room"
              selects={[
                {
                  label: "Any status",
                  value: status,
                  onChange: setStatus,
                  options: ["Active", "Inactive", "Suspended"],
                },
                {
                  label: "Any payment",
                  value: payment,
                  onChange: setPayment,
                  options: ["Paid", "Outstanding"],
                },
              ]}
            />
            <DataTable
              columns={columns}
              rows={rows.filter(
                (row) =>
                  matches(
                    search,
                    row.full_name,
                    row.student_number,
                    row.phone,
                    row.allocation?.room_code
                  ) &&
                  (!status || row.status_display === status) &&
                  (!payment || row.payment?.label === payment)
              )}
              href={(row) => `${base}/residents/${row.id}`}
              empty={rows.length ? "No residents match" : "No residents yet"}
              emptyText={
                rows.length
                  ? "Try a different search."
                  : "Students appear here once they are given a bed."
              }
            />
          </>
        )}
      </QueryView>
    </>
  );
}
