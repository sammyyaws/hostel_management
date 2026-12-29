import type { Metadata } from "next";
import AllocationDetails from "@/app/components/portal/allocations/AllocationDetails";

export const metadata: Metadata = { title: "Allocation" };

export default function Page() {
  return <AllocationDetails />;
}
