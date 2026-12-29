import type { Metadata } from "next";
import ResidentDetails from "@/app/components/portal/residents/ResidentDetails";

export const metadata: Metadata = { title: "Resident" };

export default function Page() {
  return <ResidentDetails />;
}
