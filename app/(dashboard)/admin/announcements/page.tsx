import type { Metadata } from "next";
import AnnouncementList from "@/app/components/portal/announcements/AnnouncementList";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <AnnouncementList />;
}
