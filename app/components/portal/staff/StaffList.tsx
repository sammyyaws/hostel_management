"use client";

import { useState } from "react";
import { formatDate } from "@/lib/format";
import { useGetStaffQuery } from "@/services/adminApi";
import type { Staff } from "@/types/api";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";

const columns: Column<Staff>[] = [
  { header: "Name", cell: (row) => row.full_name },
  { header: "Position", cell: (row) => row.position_display },
  { header: "Email", cell: (row) => row.email },
  { header: "Phone", cell: (row) => row.phone || "-" },
  { header: "Added", cell: (row) => formatDate(row.created_at) },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status_display}</Badge> },
];

export default function StaffList() {
  const query = useGetStaffQuery();
  const [search, setSearch] = useState("");

  return (
    <>
      <PageHeader title="Staff" description="Who can sign in to run the hostel.">
        <LinkButton href="/admin/settings/staff/add">Add staff</LinkButton>
      </PageHeader>
      <QueryView query={query}>
        {(rows) => (
          <>
            <Filters search={search} onSearch={setSearch} placeholder="Search staff" />
            <DataTable
              columns={columns}
              rows={rows.filter((row) => matches(search, row.full_name, row.email, row.phone))}
              href={(row) => `/admin/settings/staff/${row.id}`}
              empty={rows.length ? "No staff match" : "No staff yet"}
              emptyText={
                rows.length
                  ? "Try a different search."
                  : "Add porters and managers so they can sign in."
              }
            />
          </>
        )}
      </QueryView>
    </>
  );
}
