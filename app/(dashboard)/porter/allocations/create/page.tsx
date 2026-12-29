import type { Metadata } from "next";
import { Suspense } from "react";
import CreateAllocation from "@/app/components/portal/allocations/CreateAllocation";

export const metadata: Metadata = { title: "New allocation" };

export default function Page() {
  return (
    <Suspense>
      <CreateAllocation />
    </Suspense>
  );
}
