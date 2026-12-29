"use client";

import { useState } from "react";
import { FaBed, FaCheckCircle, FaHistory, FaTimesCircle } from "react-icons/fa";
import { formatDate } from "@/lib/format";
import { useGetAllocationsQuery } from "@/services/bookingsApi";
import type { Allocation } from "@/types/api";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import { StatCard, StatGrid } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

const columns: Column<Allocation>[] = [
  { header: "Student", cell: (row) => row.student_name },
  { header: "Student ID", cell: (row) => row.student_number },
  { header: "Room", cell: (row) => `${row.room_code}, ${row.bed_label}` },
  { header: "Block", cell: (row) => row.block || "-" },
  { header: "Allocated", cell: (row) => formatDate(row.allocation_date) },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

export default function AllocationList() {
  const base = usePortalBase();
  const query = useGetAllocationsQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  return (
    <>
      <PageHeader title="Allocations" description="Which student has which bed.">
        <LinkButton href={`${base}/allocations/create`}>New allocation</LinkButton>
      </PageHeader>
      <QueryView query={query}>
        {(rows) => {
          const count = (value: Allocation["status"]) =>
            rows.filter((row) => row.status === value).length;
          return (
            <>
              <StatGrid>
                <StatCard label="Active" value={count("ACTIVE")} icon={FaCheckCircle} />
                <StatCard label="Released" value={count("RELEASED")} icon={FaHistory} />
                <StatCard label="Cancelled" value={count("CANCELLED")} icon={FaTimesCircle} />
                <StatCard label="All time" value={rows.length} icon={FaBed} />
              </StatGrid>
              <Filters
                search={search}
                onSearch={setSearch}
                placeholder="Search by student or room"
                selects={[
                  {
                    label: "Any status",
                    value: status,
                    onChange: setStatus,
                    options: ["Active", "Released", "Cancelled"],
                  },
                ]}
              />
              <DataTable
                columns={columns}
                rows={rows.filter(
                  (row) =>
                    matches(search, row.student_name, row.student_number, row.room_code) &&
                    (!status || row.status_display === status)
                )}
                href={(row) => `${base}/allocations/${row.id}`}
                empty={rows.length ? "No allocations match" : "No allocations yet"}
                emptyText={
                  rows.length
                    ? "Try a different search."
                    : "They appear when you verify a payment or allocate a bed yourself."
                }
              />
            </>
          );
        }}
      </QueryView>
    </>
  );
}
