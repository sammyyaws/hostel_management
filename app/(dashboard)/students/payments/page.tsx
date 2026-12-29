import type { Metadata } from "next";
import StudentPayments from "@/app/components/portal/student/StudentPayments";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <StudentPayments />;
}
