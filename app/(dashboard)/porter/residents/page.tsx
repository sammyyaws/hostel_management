import type { Metadata } from "next";
import ResidentList from "@/app/components/portal/residents/ResidentList";

export const metadata: Metadata = { title: "Residents" };

export default function Page() {
  return <ResidentList />;
}
