import type { Metadata } from "next";
import CreateAnnouncement from "@/app/components/portal/announcements/CreateAnnouncement";

export const metadata: Metadata = { title: "New announcement" };

export default function Page() {
  return <CreateAnnouncement />;
}
