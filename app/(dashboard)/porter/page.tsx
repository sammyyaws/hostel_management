import type { Metadata } from "next";
import ManagementDashboard from "@/app/components/portal/ManagementDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <ManagementDashboard />;
}
