import type { Metadata } from "next";
import ComplaintList from "@/app/components/portal/complaints/ComplaintList";

export const metadata: Metadata = { title: "Complaints" };

export default function Page() {
  return <ComplaintList />;
}
