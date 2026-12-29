import type { Metadata } from "next";
import EditRoom from "@/app/components/portal/rooms/EditRoom";

export const metadata: Metadata = { title: "Edit room" };

export default function Page() {
  return <EditRoom />;
}
