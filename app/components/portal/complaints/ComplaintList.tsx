"use client";

import { useState } from "react";
import { FaCheckCircle, FaClock, FaInbox, FaTools } from "react-icons/fa";
import { formatDate } from "@/lib/format";
import { useGetComplaintStatsQuery, useGetComplaintsQuery } from "@/services/communityApi";
import type { Complaint } from "@/types/api";
import Badge from "../../ui/Badge";
import { StatCard, StatGrid } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

const columns: Column<Complaint>[] = [
  { header: "Complaint", cell: (row) => row.title },
  { header: "Resident", cell: (row) => row.resident_name },
  { header: "Room", cell: (row) => row.room_code || "-" },
  { header: "Category", cell: (row) => row.category },
  { header: "Priority", cell: (row) => row.priority_display },
  { header: "Sent", cell: (row) => formatDate(row.created_at) },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

export default function ComplaintList() {
  const base = usePortalBase();
  const query = useGetComplaintsQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: stats } = useGetComplaintStatsQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  return (
    <>
      <PageHeader title="Complaints" description="Problems residents have reported." />
      <QueryView query={query}>
        {(rows) => (
          <>
            {stats && (
              <StatGrid>
                <StatCard label="Pending" value={stats.open} icon={FaClock} />
                <StatCard label="In progress" value={stats.in_progress} icon={FaTools} />
                <StatCard
                  label="Resolved"
                  value={stats.resolved + stats.closed}
                  icon={FaCheckCircle}
                />
                <StatCard label="All time" value={stats.total} icon={FaInbox} />
              </StatGrid>
            )}
            <Filters
              search={search}
              onSearch={setSearch}
              placeholder="Search complaints"
              selects={[
                {
                  label: "Any status",
                  value: status,
                  onChange: setStatus,
                  options: ["Pending", "In Progress", "Resolved", "Closed"],
                },
              ]}
            />
            <DataTable
              columns={columns}
              rows={rows.filter(
                (row) =>
                  matches(search, row.title, row.resident_name, row.category, row.room_code) &&
                  (!status || row.status_display === status)
              )}
              href={(row) => `${base}/complaints/${row.id}`}
              empty={rows.length ? "No complaints match" : "No complaints"}
              emptyText={
                rows.length ? "Try a different search." : "Anything residents report will appear here."
              }
            />
          </>
        )}
      </QueryView>
    </>
  );
}
