import type { Metadata } from "next";
import StudentDashboard from "@/app/components/portal/student/StudentDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <StudentDashboard />;
}
