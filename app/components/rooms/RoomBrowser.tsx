"use client";

import { useState } from "react";
import { useGetRoomsQuery } from "@/services/roomsApi";
import type { Room } from "@/types/api";
import { Card } from "../ui/Card";
import Filters, { matches } from "../ui/Filters";
import { EmptyState, ErrorState, Skeleton } from "../ui/States";
import RoomCard from "./RoomCard";
import RoomGallery from "./gallery/RoomGallery";

export default function RoomBrowser() {
  const { data: rooms = [], isLoading, error, refetch } = useGetRoomsQuery();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [gender, setGender] = useState("");
  const [viewing, setViewing] = useState<Room | null>(null);

  const types = [...new Set(rooms.map((room) => room.room_type_name))].sort();
  const visible = rooms
    .filter(
      (room) =>
        matches(search, room.room_code, room.block, room.room_type_name) &&
        (!type || room.room_type_name === type) &&
        (!gender || room.gender === gender || room.gender === "UNASSIGNED")
    )
    .sort((a, b) => Number(b.available > 0) - Number(a.available > 0));

  return (
    <>
      <Filters
        search={search}
        onSearch={setSearch}
        placeholder="Search by room or block"
        selects={[
          { label: "Any room type", value: type, onChange: setType, options: types },
          {
            label: "Any student",
            value: gender,
            onChange: setGender,
            options: [
              { value: "MALE", label: "Male students" },
              { value: "FEMALE", label: "Female students" },
            ],
          },
        ]}
      />

      <div className="mt-8">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-96" />
            ))}
          </div>
        ) : error ? (
          <Card>
            <ErrorState error={error} onRetry={refetch} />
          </Card>
        ) : visible.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((room) => (
              <RoomCard key={room.id} room={room} onView={() => setViewing(room)} />
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState
              title="No rooms found"
              text={
                rooms.length
                  ? "Try a different search or room type."
                  : "Rooms will appear here once the hostel publishes them."
              }
            />
          </Card>
        )}
      </div>

      {viewing && <RoomGallery room={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
