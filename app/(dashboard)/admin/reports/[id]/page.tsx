import type { Metadata } from "next";
import ReportDetails from "@/app/components/portal/reports/ReportDetails";

export const metadata: Metadata = { title: "Report" };

export default function Page() {
  return <ReportDetails />;
}
