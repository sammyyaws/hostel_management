import type { Metadata } from "next";
import AllocationList from "@/app/components/portal/allocations/AllocationList";

export const metadata: Metadata = { title: "Allocations" };

export default function Page() {
  return <AllocationList />;
}
