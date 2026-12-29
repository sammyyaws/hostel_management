"use client";

import { useState } from "react";
import { FaCamera } from "react-icons/fa";
import { formatMoney } from "@/lib/format";
import type { Room } from "@/types/api";
import { LinkButton } from "../../ui/Button";
import Modal from "../../ui/Modal";
import { EmptyState } from "../../ui/States";
import { roomGender, roomPlace } from "../RoomCard";
import RoomCoverflow from "./RoomCoverflow";
import { buildRoomGallery } from "./roomGallery.utils";

export default function RoomGallery({ room, onClose }: { room: Room; onClose: () => void }) {
  const slides = buildRoomGallery(room);
  const categories = [...new Set(slides.map((slide) => slide.category))];
  const [category, setCategory] = useState(categories[0]);

  return (
    <Modal
      wide
      title={`Room ${room.room_code}`}
      description={[room.room_type_name, roomPlace(room), roomGender(room)]
        .filter(Boolean)
        .join(" · ")}
      onClose={onClose}
    >
      {slides.length ? (
        <>
          <div className="flex gap-2 overflow-x-auto">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === category}
                onClick={() => setCategory(item)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
                  item === category
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <RoomCoverflow
            key={category}
            slides={slides.filter((slide) => slide.category === category)}
          />
        </>
      ) : (
        <EmptyState
          icon={FaCamera}
          title="Photos coming soon"
          text="The hostel has not added photos of this room yet."
        />
      )}

      <div className="mt-4 flex items-center justify-between gap-4 border-t border-outline-variant pt-5">
        <div>
          <p className="text-xl font-extrabold text-primary-ink">{formatMoney(room.price)}</p>
          <p className="text-xs text-on-surface-variant">per bed, per year</p>
        </div>
        {room.available > 0 && (
          <LinkButton href={`/rooms/${room.id}/book`}>Book this room</LinkButton>
        )}
      </div>
    </Modal>
  );
}
