import type { Metadata } from "next";
import RoomDetails from "@/app/components/portal/rooms/RoomDetails";

export const metadata: Metadata = { title: "Room" };

export default function Page() {
  return <RoomDetails />;
}
