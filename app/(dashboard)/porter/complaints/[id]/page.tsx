import type { Metadata } from "next";
import ComplaintDetails from "@/app/components/portal/complaints/ComplaintDetails";

export const metadata: Metadata = { title: "Complaint" };

export default function Page() {
  return <ComplaintDetails />;
}
