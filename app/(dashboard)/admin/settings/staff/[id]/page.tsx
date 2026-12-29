import type { Metadata } from "next";
import StaffDetails from "@/app/components/portal/staff/StaffDetails";

export const metadata: Metadata = { title: "Staff member" };

export default function Page() {
  return <StaffDetails />;
}
