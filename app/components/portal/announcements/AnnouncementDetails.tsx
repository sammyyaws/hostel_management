"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import { useUser } from "@/lib/hooks";
import {
  useDeleteAnnouncementMutation,
  useGetAnnouncementQuery,
  usePublishAnnouncementMutation,
} from "@/services/communityApi";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import ConfirmModal from "../ConfirmModal";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

export default function AnnouncementDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const user = useUser();
  const query = useGetAnnouncementQuery(id);
  const [publish, { isLoading: publishing }] = usePublishAnnouncementMutation();
  const [remove] = useDeleteAnnouncementMutation();
  const [confirming, setConfirming] = useState(false);

  return (
    <QueryView query={query}>
      {(item) => (
        <>
          <PageHeader
            title={item.title}
            back={{ href: `${base}/announcements`, label: "Announcements" }}
          >
            {(user?.role === "ADMIN" || user?.email === item.created_by_email) && (
              <Button variant="outline" onClick={() => setConfirming(true)}>
                Delete
              </Button>
            )}
            {(item.status === "Draft" || item.status === "Scheduled") && (
              <Button
                loading={publishing}
                onClick={() =>
                  publish(id)
                    .unwrap()
                    .then(() => toast.success("Announcement published"), toast.error)
                }
              >
                Publish now
              </Button>
            )}
          </PageHeader>
          <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
            <SectionCard title="Message">
              <p className="whitespace-pre-wrap leading-7">{item.message}</p>
            </SectionCard>
            <SectionCard title="Details" action={<Badge>{item.status}</Badge>}>
              <Details
                items={[
                  ["For", item.audience_display],
                  ["Read by", String(item.read_count)],
                  ["Published", formatDateTime(item.published_at)],
                  ["Written by", item.created_by_email],
                ]}
              />
            </SectionCard>
          </div>
          {confirming && (
            <ConfirmModal
              title="Delete this announcement?"
              description="People will no longer see it. This cannot be undone."
              action="Delete announcement"
              onClose={() => setConfirming(false)}
              onConfirm={async () => {
                await remove(id).unwrap();
                toast.success("Announcement deleted");
                router.replace(`${base}/announcements`);
              }}
            />
          )}
        </>
      )}
    </QueryView>
  );
}
