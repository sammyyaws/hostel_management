"use client";

import { useParams, useRouter } from "next/navigation";
import { useGetRoomQuery, useUpdateRoomMutation } from "@/services/roomsApi";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";
import RoomForm from "./RoomForm";

export default function EditRoom() {
  const id = Number(useParams<{ roomId: string }>().roomId);
  const base = usePortalBase();
  const router = useRouter();
  const toast = useToast();
  const query = useGetRoomQuery(id);
  const [updateRoom] = useUpdateRoomMutation();

  return (
    <>
      <PageHeader title="Edit room" back={{ href: `${base}/rooms/${id}`, label: "Room details" }} />
      <QueryView query={query}>
        {(room) => (
          <RoomForm
            room={room}
            onSave={async (body) => {
              await updateRoom({ id, body }).unwrap();
              toast.success("Room updated");
              router.push(`${base}/rooms/${id}`);
            }}
          />
        )}
      </QueryView>
    </>
  );
}
