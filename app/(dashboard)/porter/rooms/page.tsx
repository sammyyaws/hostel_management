import type { Metadata } from "next";
import RoomList from "@/app/components/portal/rooms/RoomList";

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return <RoomList />;
}
