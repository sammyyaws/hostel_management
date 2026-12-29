"use client";

import { useState } from "react";
import { FaBell } from "react-icons/fa";
import { formatDateTime } from "@/lib/format";
import {
  useGetNotificationsQuery,
  useReadAllNotificationsMutation,
} from "@/services/communityApi";
import { Button } from "../ui/Button";
import Modal from "../ui/Modal";
import { EmptyState } from "../ui/States";

export default function NotificationsMenu() {
  const { data: notifications = [] } = useGetNotificationsQuery(undefined, {
    pollingInterval: 60_000,
    skipPollingIfUnfocused: true,
  });
  const [readAll, { isLoading }] = useReadAllNotificationsMutation();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((item) => !item.is_read).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-lg text-on-surface-variant hover:bg-surface-container"
      >
        <FaBell />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1 text-[11px] font-bold text-on-error">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <Modal title="Notifications" onClose={() => setOpen(false)}>
          {notifications.length ? (
            <>
              <ul className="divide-y divide-outline-variant">
                {notifications.slice(0, 20).map((item) => (
                  <li key={item.id} className="flex gap-3 py-4 first:pt-0">
                    <span
                      className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                        item.is_read ? "bg-outline-variant" : "bg-secondary"
                      }`}
                    />
                    <div>
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className="mt-0.5 text-sm text-on-surface-variant">{item.message}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {formatDateTime(item.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              {unread > 0 && (
                <Button
                  variant="outline"
                  className="mt-4 w-full"
                  loading={isLoading}
                  onClick={() => readAll()}
                >
                  Mark all as read
                </Button>
              )}
            </>
          ) : (
            <EmptyState icon={FaBell} title="You are all caught up" />
          )}
        </Modal>
      )}
    </>
  );
}
