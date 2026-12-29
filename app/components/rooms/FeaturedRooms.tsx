"use client";

import { useGetRoomsQuery } from "@/services/roomsApi";
import { Section } from "../marketing/Section";
import { LinkButton } from "../ui/Button";
import { Skeleton } from "../ui/States";
import RoomCard from "./RoomCard";

/** Up to three rooms with free beds. Hidden when there are none to show. */
export default function FeaturedRooms() {
  const { data, isLoading } = useGetRoomsQuery();
  const rooms = (data ?? []).filter((room) => room.available > 0).slice(0, 3);

  if (!isLoading && !rooms.length) return null;

  return (
    <Section
      title="Rooms available now"
      text="Live availability, updated as beds are booked."
      action={
        <LinkButton href="/rooms" variant="outline">
          View all rooms
        </LinkButton>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-96" />)
          : rooms.map((room) => <RoomCard key={room.id} room={room} />)}
      </div>
    </Section>
  );
}
