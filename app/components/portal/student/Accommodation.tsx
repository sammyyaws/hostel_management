"use client";

import { FaBed } from "react-icons/fa";
import { brand } from "@/config/brand";
import { formatDate, formatMoney } from "@/lib/format";
import { useGetStudentDashboardQuery } from "@/services/bookingsApi";
import { useGetRoomsQuery } from "@/services/roomsApi";
import Badge from "../../ui/Badge";
import { LinkButton } from "../../ui/Button";
import { Card, Details } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import Photo from "../../ui/Photo";
import { EmptyState } from "../../ui/States";
import QueryView from "../QueryView";

export default function Accommodation() {
  const query = useGetStudentDashboardQuery(undefined, { refetchOnMountOrArgChange: true });
  const { data: rooms } = useGetRoomsQuery();

  return (
    <>
      <PageHeader title="My room" description="Where you are staying." />
      <QueryView query={query}>
        {({ accommodation, booking }) => (
          <Card className="overflow-hidden">
            {accommodation && booking ? (
              <>
                <div className="relative h-56 sm:h-72">
                  <Photo
                    src={rooms?.find((room) => room.id === booking.room)?.cover_photo}
                    alt={`Room ${accommodation.room_code}`}
                  />
                </div>
                <div className="p-5 sm:p-7">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <h2 className="text-2xl font-extrabold tracking-tight">
                      {accommodation.room_code}, {accommodation.bed_label}
                    </h2>
                    <Badge>{accommodation.status_display}</Badge>
                  </div>
                  <Details
                    items={[
                      ["Block", accommodation.block],
                      ["Floor", accommodation.floor],
                      ["Room type", booking.room_type],
                      ["Price", formatMoney(booking.price)],
                      ["Academic year", brand.academicYear],
                      ["Checked in", formatDate(accommodation.check_in_date)],
                    ]}
                  />
                </div>
              </>
            ) : (
              <EmptyState
                icon={FaBed}
                title="You have not booked a room yet"
                action={<LinkButton href="/rooms">Find a room</LinkButton>}
              />
            )}
          </Card>
        )}
      </QueryView>
    </>
  );
}
