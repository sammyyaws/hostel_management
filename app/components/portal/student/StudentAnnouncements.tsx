"use client";

import { FaBullhorn } from "react-icons/fa";
import { formatDate } from "@/lib/format";
import {
  useGetAnnouncementFeedQuery,
  useReadAnnouncementMutation,
} from "@/services/communityApi";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { EmptyState } from "../../ui/States";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";

export default function StudentAnnouncements() {
  const toast = useToast();
  const query = useGetAnnouncementFeedQuery(undefined, { refetchOnMountOrArgChange: true });
  const [markRead] = useReadAnnouncementMutation();

  return (
    <>
      <PageHeader title="Announcements" description="News from the hostel." />
      <QueryView query={query}>
        {(items) =>
          items.length ? (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.id}>
                  <Card className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="text-lg font-bold">{item.title}</h2>
                      {!item.is_read && <Badge tone="info">New</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      {formatDate(item.published_at)}
                    </p>
                    <p className="mt-4 whitespace-pre-wrap leading-7">{item.message}</p>
                    {!item.is_read && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-5"
                        onClick={() => markRead(item.id).unwrap().catch(toast.error)}
                      >
                        Mark as read
                      </Button>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <Card>
              <EmptyState icon={FaBullhorn} title="No announcements yet" />
            </Card>
          )
        }
      </QueryView>
    </>
  );
}
