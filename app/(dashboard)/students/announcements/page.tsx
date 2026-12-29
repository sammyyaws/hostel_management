import type { Metadata } from "next";
import StudentAnnouncements from "@/app/components/portal/student/StudentAnnouncements";

export const metadata: Metadata = { title: "Announcements" };

export default function Page() {
  return <StudentAnnouncements />;
}
