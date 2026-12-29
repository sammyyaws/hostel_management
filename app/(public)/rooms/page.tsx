import type { Metadata } from "next";
import RoomBrowser from "@/app/components/rooms/RoomBrowser";

export const metadata: Metadata = { title: "Rooms" };

export default function RoomsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="text-4xl font-extrabold tracking-tight">Find your room</h1>
      <p className="mb-8 mt-3 max-w-xl text-on-surface-variant">
        Compare rooms, look around, and book the exact bed you want.
      </p>
      <RoomBrowser />
    </div>
  );
}
