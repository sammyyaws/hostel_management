import type { Metadata } from "next";
import StudentProfile from "@/app/components/portal/student/StudentProfile";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return <StudentProfile />;
}
