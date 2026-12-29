import type { Metadata } from "next";
import StaffList from "@/app/components/portal/staff/StaffList";

export const metadata: Metadata = { title: "Staff" };

export default function Page() {
  return <StaffList />;
}
