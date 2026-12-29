"use client";

import Link from "next/link";
import { FaBed, FaBullhorn, FaCalendarAlt, FaWallet } from "react-icons/fa";
import { brand } from "@/config/brand";
import { formatDate, formatMoney } from "@/lib/format";
import { useGetStudentDashboardQuery } from "@/services/bookingsApi";
import { LinkButton } from "../../ui/Button";
import { Card, SectionCard, StatCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { EmptyState } from "../../ui/States";
import QueryView from "../QueryView";
import BookingStatus from "./BookingStatus";

export default function StudentDashboard() {
  const query = useGetStudentDashboardQuery(undefined, { refetchOnMountOrArgChange: true });

  return (
    <QueryView query={query}>
      {({ profile, booking, payment, announcements }) => (
        <>
          <PageHeader
            title={`Hello, ${profile.full_name.split(" ")[0]}`}
            description={`Your stay at ${brand.name}.`}
          />

          {booking ? (
            <>
              <BookingStatus booking={booking} />
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  label="Room"
                  value={booking.room_code}
                  hint={booking.bed_label}
                  icon={FaBed}
                />
                <StatCard
                  label="Left to pay"
                  value={formatMoney(payment?.balance)}
                  hint={`${formatMoney(payment?.amount_paid)} paid`}
                  icon={FaWallet}
                />
                <StatCard label="Academic year" value={brand.academicYear} icon={FaCalendarAlt} />
              </div>
            </>
          ) : (
            <Card>
              <EmptyState
                icon={FaBed}
                title="You have not booked a room yet"
                text="Choose a room, pick your bed, and we will hold it while you pay."
                action={<LinkButton href="/rooms">Find a room</LinkButton>}
              />
            </Card>
          )}

          <SectionCard
            title="Announcements"
            action={
              announcements.length > 0 && (
                <Link
                  href="/students/announcements"
                  className="text-sm font-semibold text-primary-ink hover:underline"
                >
                  View all
                </Link>
              )
            }
          >
            {announcements.length ? (
              <ul className="divide-y divide-outline-variant">
                {announcements.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                    <FaBullhorn className="mt-1 shrink-0 text-primary-ink" aria-hidden />
                    <div>
                      <p className="font-bold">{item.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">
                        {item.message}
                      </p>
                      <p className="mt-1.5 text-xs text-on-surface-variant">
                        {formatDate(item.published_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-on-surface-variant">Nothing new from the hostel.</p>
            )}
          </SectionCard>
        </>
      )}
    </QueryView>
  );
}
