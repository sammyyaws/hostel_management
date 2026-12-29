import type { Metadata } from "next";
import AddRoom from "@/app/components/portal/rooms/AddRoom";

export const metadata: Metadata = { title: "Add room" };

export default function Page() {
  return <AddRoom />;
}
