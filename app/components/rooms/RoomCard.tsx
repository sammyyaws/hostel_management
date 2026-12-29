import { FaBed, FaBuilding, FaVenusMars } from "react-icons/fa";
import { formatMoney } from "@/lib/format";
import type { Room } from "@/types/api";
import Badge from "../ui/Badge";
import { Button, LinkButton } from "../ui/Button";
import { Card } from "../ui/Card";
import Photo from "../ui/Photo";

export const roomGender = (room: Room) =>
  ({ MALE: "Male students", FEMALE: "Female students", UNASSIGNED: "All students" })[
    room.gender
  ];

export const roomPlace = (room: { block: string | null; floor: string | null }) =>
  [room.block, room.floor].filter(Boolean).join(", ");

export default function RoomCard({ room, onView }: { room: Room; onView?: () => void }) {
  const bookable = room.available > 0;

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition hover:shadow-lift">
      <div className="relative h-52 overflow-hidden">
        <Photo src={room.cover_photo} alt={`Room ${room.room_code}`} />
        <span className="absolute left-4 top-4">
          <Badge>{room.status_display}</Badge>
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">{room.room_code}</h3>
            <p className="text-sm text-on-surface-variant">{room.room_type_name}</p>
          </div>
          <p className="text-right">
            <span className="block text-lg font-extrabold text-primary-ink">
              {formatMoney(room.price)}
            </span>
            <span className="text-xs text-on-surface-variant">per bed, per year</span>
          </p>
        </div>
        <ul className="my-5 space-y-2 text-sm text-on-surface-variant">
          {roomPlace(room) && (
            <li className="flex items-center gap-2.5">
              <FaBuilding aria-hidden /> {roomPlace(room)}
            </li>
          )}
          <li className="flex items-center gap-2.5">
            <FaVenusMars aria-hidden /> {roomGender(room)}
          </li>
          <li className="flex items-center gap-2.5">
            <FaBed aria-hidden /> {room.available} of {room.capacity} beds free
          </li>
        </ul>
        <div className="mt-auto flex gap-3">
          {onView && (
            <Button variant="outline" className="flex-1" onClick={onView}>
              View photos
            </Button>
          )}
          {bookable ? (
            <LinkButton href={`/rooms/${room.id}/book`} className="flex-1">
              Book
            </LinkButton>
          ) : (
            <Button disabled className="flex-1">
              {room.status_display}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
