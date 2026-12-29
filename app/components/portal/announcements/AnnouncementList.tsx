"use client";

import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import { useGetAnnouncementsQuery } from "@/services/communityApi";
import type { Announcement } from "@/types/api";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

const columns: Column<Announcement>[] = [
  { header: "Title", cell: (row) => row.title },
  { header: "For", cell: (row) => row.audience_display },
  { header: "Published", cell: (row) => formatDateTime(row.published_at) },
  { header: "Read by", cell: (row) => row.read_count },
  { header: "Status", badge: true, cell: (row) => <Badge>{row.status}</Badge> },
];

export default function AnnouncementList() {
  const base = usePortalBase();
  const query = useGetAnnouncementsQuery();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  return (
    <>
      <PageHeader title="Announcements" description="Messages to residents and staff.">
        <LinkButton href={`${base}/announcements/create`}>New announcement</LinkButton>
      </PageHeader>
      <QueryView query={query}>
        {(rows) => (
          <>
            <Filters
              search={search}
              onSearch={setSearch}
              placeholder="Search announcements"
              selects={[
                {
                  label: "Any status",
                  value: status,
                  onChange: setStatus,
                  options: ["Published", "Scheduled", "Draft", "Expired"],
                },
              ]}
            />
            <DataTable
              columns={columns}
              rows={rows.filter(
                (row) => matches(search, row.title) && (!status || row.status === status)
              )}
              href={(row) => `${base}/announcements/${row.id}`}
              empty={rows.length ? "No announcements match" : "No announcements yet"}
              emptyText={
                rows.length ? "Try a different search." : "Write one to reach your residents."
              }
            />
          </>
        )}
      </QueryView>
    </>
  );
}
