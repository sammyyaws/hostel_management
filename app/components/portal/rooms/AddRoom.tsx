"use client";

import { useRouter } from "next/navigation";
import { useCreateRoomMutation } from "@/services/roomsApi";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import { usePortalBase } from "../usePortalBase";
import RoomForm from "./RoomForm";

export default function AddRoom() {
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const [createRoom] = useCreateRoomMutation();

  return (
    <>
      <PageHeader title="Add room" back={{ href: `${base}/rooms`, label: "Rooms" }} />
      <RoomForm
        onSave={async (values) => {
          const room = await createRoom(values).unwrap();
          toast.success(`${room.room_code} added`);
          router.push(`${base}/rooms/${room.id}`);
        }}
      />
    </>
  );
}
