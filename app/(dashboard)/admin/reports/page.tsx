import type { Metadata } from "next";
import ReportList from "@/app/components/portal/reports/ReportList";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportList />;
}
