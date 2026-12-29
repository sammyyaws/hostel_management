"use client";

import { useState } from "react";
import { FaBed, FaCheckCircle, FaDoorOpen, FaUsers } from "react-icons/fa";
import { formatMoney } from "@/lib/format";
import { useGetRoomsQuery } from "@/services/roomsApi";
import type { Room } from "@/types/api";
import { roomGender, roomPlace } from "../../rooms/RoomCard";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import { StatCard, StatGrid } from "../../ui/Card";
import DataTable, { type Column } from "../../ui/DataTable";
import Filters, { matches } from "../../ui/Filters";
import PageHeader from "../../ui/PageHeader";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

const columns: Column<Room>[] = [
  { header: "Room", cell: (room) => room.room_code },
  { header: "Location", cell: (room) => roomPlace(room) || "-" },
  { header: "Type", cell: (room) => room.room_type_name },
  { header: "For", cell: (room) => roomGender(room) },
  { header: "Beds free", cell: (room) => `${room.available} of ${room.capacity}` },
  { header: "Price", cell: (room) => formatMoney(room.price) },
  {
    header: "Status",
    badge: true,
    cell: (room) => <Badge>{room.published ? room.status_display : "Hidden"}</Badge>,
  },
];

export default function RoomList() {
  const base = usePortalBase();
  const query = useGetRoomsQuery();
  const [search, setSearch] = useState("");
  const [block, setBlock] = useState("");
  const [status, setStatus] = useState("");

  return (
    <>
      <PageHeader title="Rooms" description="Rooms, beds and who is in them.">
        <LinkButton href={`${base}/rooms/add`}>Add room</LinkButton>
      </PageHeader>
      <QueryView query={query}>
        {(rooms) => {
          const total = (key: "capacity" | "occupied" | "available") =>
            rooms.reduce((sum, room) => sum + room[key], 0);
          return (
            <>
              <StatGrid>
                <StatCard label="Rooms" value={rooms.length} icon={FaDoorOpen} />
                <StatCard label="Beds" value={total("capacity")} icon={FaBed} />
                <StatCard label="Occupied" value={total("occupied")} icon={FaUsers} />
                <StatCard label="Free" value={total("available")} icon={FaCheckCircle} />
              </StatGrid>
              <Filters
                search={search}
                onSearch={setSearch}
                placeholder="Search rooms"
                selects={[
                  {
                    label: "All blocks",
                    value: block,
                    onChange: setBlock,
                    options: [...new Set(rooms.map((room) => room.block ?? ""))]
                      .filter(Boolean)
                      .sort(),
                  },
                  {
                    label: "Any status",
                    value: status,
                    onChange: setStatus,
                    options: ["Available", "Full", "Maintenance"],
                  },
                ]}
              />
              <DataTable
                columns={columns}
                rows={rooms.filter(
                  (room) =>
                    matches(search, room.room_code, room.room_type_name) &&
                    (!block || room.block === block) &&
                    (!status || room.status_display === status)
                )}
                href={(room) => `${base}/rooms/${room.id}`}
                empty={rooms.length ? "No rooms match" : "No rooms yet"}
                emptyText={
                  rooms.length
                    ? "Try a different search."
                    : "Add your first room to start taking bookings."
                }
              />
            </>
          );
        }}
      </QueryView>
    </>
  );
}
