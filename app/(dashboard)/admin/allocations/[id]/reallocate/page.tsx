import type { Metadata } from "next";
import ReallocateBed from "@/app/components/portal/allocations/ReallocateBed";

export const metadata: Metadata = { title: "Move student" };

export default function Page() {
  return <ReallocateBed />;
}
