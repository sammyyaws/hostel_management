import type { Metadata } from "next";
import { Suspense } from "react";
import BookRoom from "@/app/components/rooms/bookings/BookRoom";
import { PageSkeleton } from "@/app/components/ui/States";

export const metadata: Metadata = { title: "Book a room" };

export default function BookRoomPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<PageSkeleton />}>
        <BookRoom />
      </Suspense>
    </div>
  );
}
