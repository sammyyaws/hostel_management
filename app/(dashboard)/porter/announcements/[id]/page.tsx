import type { Metadata } from "next";
import AnnouncementDetails from "@/app/components/portal/announcements/AnnouncementDetails";

export const metadata: Metadata = { title: "Announcement" };

export default function Page() {
  return <AnnouncementDetails />;
}
