"use client";

import { useParams } from "next/navigation";
import { formatDateTime } from "@/lib/format";
import { useGetComplaintQuery, useUpdateComplaintMutation } from "@/services/communityApi";
import type { Complaint } from "@/types/api";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

export default function ComplaintDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const toast = useToast();
  const query = useGetComplaintQuery(id);
  const [update, { isLoading }] = useUpdateComplaintMutation();

  const change = (status: Complaint["status"]) =>
    update({ id, status })
      .unwrap()
      .then(() => toast.success("Updated. The resident has been notified."), toast.error);

  return (
    <QueryView query={query}>
      {(item) => {
        const closed = item.status === "RESOLVED" || item.status === "CLOSED";
        return (
          <>
            <PageHeader
              title={item.title}
              description={[item.resident_name, item.room_code].filter(Boolean).join(", ")}
              back={{ href: `${base}/complaints`, label: "Complaints" }}
            >
              {item.status !== "IN_PROGRESS" && (
                <Button
                  variant="outline"
                  disabled={isLoading}
                  onClick={() => change("IN_PROGRESS")}
                >
                  {closed ? "Reopen" : "Start work"}
                </Button>
              )}
              {!closed && (
                <Button disabled={isLoading} onClick={() => change("RESOLVED")}>
                  Mark resolved
                </Button>
              )}
            </PageHeader>
            <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
              <SectionCard title="What happened">
                <p className="whitespace-pre-wrap leading-7">{item.description}</p>
              </SectionCard>
              <SectionCard title="Details" action={<Badge>{item.status_display}</Badge>}>
                <Details
                  items={[
                    ["Category", item.category],
                    ["Priority", item.priority_display],
                    ["Student ID", item.student_number],
                    ["Room", item.room_code],
                    ["Sent", formatDateTime(item.created_at)],
                    ["Resolved", formatDateTime(item.resolved_at)],
                  ]}
                />
              </SectionCard>
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
