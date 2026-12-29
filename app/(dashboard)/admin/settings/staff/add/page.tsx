import type { Metadata } from "next";
import AddStaff from "@/app/components/portal/staff/AddStaff";

export const metadata: Metadata = { title: "Add staff" };

export default function Page() {
  return <AddStaff />;
}
