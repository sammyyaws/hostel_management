"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FaArrowLeft } from "react-icons/fa";
import { formatMoney } from "@/lib/format";
import { apiErrorMessage } from "@/lib/apiError";
import { useUser } from "@/lib/hooks";
import { useCreateBookingMutation } from "@/services/bookingsApi";
import { useGetRoomQuery } from "@/services/roomsApi";
import { Button } from "../../ui/Button";
import { Card, SectionCard } from "../../ui/Card";
import Photo from "../../ui/Photo";
import { Alert, ErrorState, PageSkeleton } from "../../ui/States";
import { useToast } from "../../ui/Toast";
import { roomGender, roomPlace } from "../RoomCard";
import RoomGallery from "../gallery/RoomGallery";
import BedSelector from "./BedSelector";
import EligibilityModal from "./EligibilityModal";

export default function BookRoom() {
  const { id } = useParams<{ id: string }>();
  const bedFromLink = Number(useSearchParams().get("bed")) || null;
  const router = useRouter();
  const toast = useToast();
  const user = useUser();

  const { data: room, error, refetch } = useGetRoomQuery(Number(id), {
    refetchOnMountOrArgChange: true,
  });
  const [createBooking, { isLoading: booking, error: bookingError }] =
    useCreateBookingMutation();
  const [chosen, setChosen] = useState<number | null>(bedFromLink);
  const [checking, setChecking] = useState(false);
  const [gallery, setGallery] = useState(false);

  if (error) {
    return (
      <Card>
        <ErrorState error={error} onRetry={refetch} />
      </Card>
    );
  }
  if (!room) return <PageSkeleton />;

  const closed = room.status_display === "Maintenance";
  const bed = room.beds.find(
    (item) => item.id === chosen && item.availability === "Available" && !closed
  );
  const isStaff = user && user.role !== "STUDENT";

  const submit = async () => {
    if (!bed) return;
    if (!user) {
      setChecking(true);
      return;
    }
    try {
      await createBooking(bed.id).unwrap();
      toast.success("Your bed is held. Upload your payment to confirm it.");
      router.push("/students/payments");
    } catch {
      // The message is shown under the button.
    }
  };

  return (
    <>
      <Link
        href="/rooms"
        className="inline-flex items-center gap-2 text-sm font-medium text-on-surface-variant hover:text-primary-ink"
      >
        <FaArrowLeft size={12} aria-hidden /> All rooms
      </Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Book {room.room_code}</h1>
      <p className="mt-2 text-on-surface-variant">
        {[room.room_type_name, roomPlace(room), roomGender(room)].filter(Boolean).join(" · ")}
      </p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setGallery(true)}
            aria-label={`View photos of ${room.room_code}`}
            className="relative block h-56 w-full overflow-hidden rounded-card sm:h-72"
          >
            <Photo src={room.cover_photo} alt="" />
            {room.cover_photo && (
              <span className="absolute bottom-4 right-4 rounded-control bg-surface-container-lowest px-4 py-2 text-sm font-semibold shadow-lift">
                View photos
              </span>
            )}
          </button>
          <SectionCard
            title="Choose your bed"
            description={`${room.available} of ${room.capacity} beds are free`}
          >
            <BedSelector
              beds={room.beds}
              selected={bed?.id ?? null}
              onSelect={setChosen}
              disabled={closed}
            />
          </SectionCard>
        </div>

        <SectionCard title="Booking summary" className="lg:sticky lg:top-24">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">Room</dt>
              <dd className="font-semibold">{room.room_code}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-on-surface-variant">Bed</dt>
              <dd className="font-semibold">{bed?.bed_label ?? "Not selected"}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-outline-variant pt-4">
              <dt className="font-semibold">Total for the year</dt>
              <dd className="text-xl font-extrabold text-primary-ink">
                {formatMoney(room.price)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-4">
            {isStaff ? (
              <Alert tone="info">
                You are signed in as staff. Use Allocations to place a student in this room.
              </Alert>
            ) : (
              <Button className="w-full" size="lg" disabled={!bed} loading={booking} onClick={submit}>
                {!bed ? "Select a bed" : user ? "Confirm booking" : "Continue"}
              </Button>
            )}
            {bookingError && <Alert>{apiErrorMessage(bookingError)}</Alert>}
            <p className="text-xs leading-5 text-on-surface-variant">
              We hold the bed while you upload proof of payment. It is confirmed once the
              hostel verifies your payment.
            </p>
          </div>
        </SectionCard>
      </div>

      {checking && bed && (
        <EligibilityModal room={room} bedId={bed.id} onClose={() => setChecking(false)} />
      )}
      {gallery && <RoomGallery room={room} onClose={() => setGallery(false)} />}
    </>
  );
}
