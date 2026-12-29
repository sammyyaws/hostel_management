import type { Metadata } from "next";
import StudentComplaints from "@/app/components/portal/student/StudentComplaints";

export const metadata: Metadata = { title: "Complaints" };

export default function Page() {
  return <StudentComplaints />;
}
