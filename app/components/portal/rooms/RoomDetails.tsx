"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { FaBed } from "react-icons/fa";
import { formatMoney } from "@/lib/format";
import { useUser } from "@/lib/hooks";
import {
  useDeleteRoomMutation,
  useGetRoomQuery,
  useSetBedStatusMutation,
  useUpdateRoomMutation,
} from "@/services/roomsApi";
import type { Bed, Room, RoomInput } from "@/types/api";
import { roomGender, roomPlace } from "../../rooms/RoomCard";
import RoomGallery from "../../rooms/gallery/RoomGallery";
import Badge from "../../ui/Badge";
import { Button, LinkButton } from "../../ui/Button";
import { Card, Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import ConfirmModal from "../ConfirmModal";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

function BedCard({ bed, base, closed }: { bed: Bed; base: string; closed: boolean }) {
  const toast = useToast();
  const [setStatus, { isLoading }] = useSetBedStatusMutation();
  const inMaintenance = bed.availability === "Maintenance";

  const toggle = () =>
    setStatus({ id: bed.id, status: inMaintenance ? "AVAILABLE" : "MAINTENANCE" })
      .unwrap()
      .then(() => toast.success(`${bed.bed_label} updated`), toast.error);

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2.5 font-bold">
          <FaBed className="text-primary-ink" aria-hidden /> {bed.bed_label}
        </h3>
        <Badge>{bed.availability}</Badge>
      </div>
      <div className="mt-4 flex-1 text-sm">
        {bed.resident ? (
          <Link
            href={`${base}/allocations/${bed.resident.allocation_id}`}
            className="font-semibold text-primary-ink hover:underline"
          >
            {bed.resident.full_name}
            <span className="block text-xs font-normal text-on-surface-variant">
              {bed.resident.student_id}
            </span>
          </Link>
        ) : (
          <p className="text-on-surface-variant">
            {bed.availability === "Reserved" ? "Held by a booking" : "No resident"}
          </p>
        )}
      </div>
      {(bed.availability === "Available" || inMaintenance) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {!inMaintenance && !closed && (
            <LinkButton size="sm" href={`${base}/allocations/create?bed=${bed.id}`}>
              Allocate
            </LinkButton>
          )}
          <Button size="sm" variant="outline" loading={isLoading} onClick={toggle}>
            {inMaintenance ? "Mark available" : "Maintenance"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function RoomView({ room }: { room: Room }) {
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const user = useUser();
  const [updateRoom, { isLoading: updating }] = useUpdateRoomMutation();
  const [deleteRoom] = useDeleteRoomMutation();
  const [showGallery, setShowGallery] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const closed = room.status_display === "Maintenance";

  const change = (body: RoomInput, message: string) =>
    updateRoom({ id: room.id, body })
      .unwrap()
      .then(() => toast.success(message), toast.error);

  return (
    <>
      <PageHeader
        title={room.room_code}
        description={[room.room_type_name, roomPlace(room)].filter(Boolean).join(" · ")}
        back={{ href: `${base}/rooms`, label: "Rooms" }}
      >
        <Button variant="outline" onClick={() => setShowGallery(true)}>
          View photos
        </Button>
        <LinkButton href={`${base}/rooms/${room.id}/edit`}>Edit room</LinkButton>
      </PageHeader>

      <SectionCard
        title="Room details"
        action={<Badge>{room.published ? room.status_display : "Hidden"}</Badge>}
      >
        <Details
          items={[
            ["Price per bed", formatMoney(room.price)],
            ["Who can book", roomGender(room)],
            ["Beds free", `${room.available} of ${room.capacity}`],
            ["Shown to students", room.published ? "Yes" : "No"],
          ]}
        />
        <div className="mt-6 flex flex-wrap gap-3 border-t border-outline-variant pt-5">
          <Button
            size="sm"
            variant="outline"
            disabled={updating}
            onClick={() =>
              change(
                { published: !room.published },
                room.published ? "Room hidden from students" : "Room is now visible to students"
              )
            }
          >
            {room.published ? "Hide from students" : "Show to students"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={updating}
            onClick={() =>
              change(
                { status: closed ? "AVAILABLE" : "MAINTENANCE" },
                closed ? "Room reopened" : "Room closed for maintenance"
              )
            }
          >
            {closed ? "Reopen room" : "Close for maintenance"}
          </Button>
          {user?.role === "ADMIN" && (
            <Button size="sm" variant="danger" onClick={() => setConfirming(true)}>
              Delete room
            </Button>
          )}
        </div>
      </SectionCard>

      <h2 className="text-lg font-bold">Beds</h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {room.beds.map((bed) => (
          <BedCard key={bed.id} bed={bed} base={base} closed={closed} />
        ))}
      </div>

      {showGallery && <RoomGallery room={room} onClose={() => setShowGallery(false)} />}
      {confirming && (
        <ConfirmModal
          title={`Delete ${room.room_code}?`}
          description="This removes the room, its beds and its photos. It cannot be undone."
          action="Delete room"
          onClose={() => setConfirming(false)}
          onConfirm={async () => {
            await deleteRoom(room.id).unwrap();
            toast.success(`${room.room_code} deleted`);
            router.replace(`${base}/rooms`);
          }}
        />
      )}
    </>
  );
}

export default function RoomDetails() {
  const id = Number(useParams<{ roomId: string }>().roomId);
  const query = useGetRoomQuery(id);
  return <QueryView query={query}>{(room) => <RoomView room={room} />}</QueryView>;
}
