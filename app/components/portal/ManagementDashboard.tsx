"use client";

import Link from "next/link";
import { FaBed, FaComments, FaUsers, FaWallet } from "react-icons/fa";
import { formatDateTime, formatMoney } from "@/lib/format";
import { useGetDashboardQuery } from "@/services/adminApi";
import type { Dashboard } from "@/types/api";
import { LinkButton } from "../ui/Button";
import { SectionCard, StatCard, StatGrid } from "../ui/Card";
import PageHeader from "../ui/PageHeader";
import { EmptyState } from "../ui/States";
import QueryView from "./QueryView";
import { usePortalBase } from "./usePortalBase";

const legend = [
  ["Occupied", "bg-primary"],
  ["Reserved", "bg-secondary"],
  ["Maintenance", "bg-outline"],
  ["Free", "bg-surface-container-high"],
];

function Occupancy({ data }: { data: Dashboard["occupancy"] }) {
  if (!data.total_beds) {
    return <EmptyState icon={FaBed} title="No rooms yet" text="Add a room to see occupancy." />;
  }
  return (
    <div className="space-y-5">
      {data.by_block.map((block) => {
        const width = (count: number) => ({ width: `${(count / block.total_beds) * 100}%` });
        return (
          <div key={block.block}>
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold">{block.block}</span>
              <span className="text-on-surface-variant">
                {block.occupied} of {block.total_beds} beds occupied
              </span>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-surface-container-high">
              <span className="bg-primary" style={width(block.occupied)} />
              <span className="bg-secondary" style={width(block.reserved)} />
              <span className="bg-outline" style={width(block.maintenance)} />
            </div>
          </div>
        );
      })}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-on-surface-variant">
        {legend.map(([name, colour]) => (
          <li key={name} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${colour}`} /> {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ManagementDashboard() {
  const base = usePortalBase();
  const query = useGetDashboardQuery(undefined, { refetchOnMountOrArgChange: true });

  return (
    <>
      <PageHeader title="Dashboard" description="What is happening in the hostel today.">
        <LinkButton href={`${base}/allocations/create`}>New allocation</LinkButton>
      </PageHeader>

      <QueryView query={query}>
        {({ occupancy, finance, residents, open_complaints, recent_activity }) => (
          <>
            {finance.pending_count > 0 && (
              <Link
                href={`${base}/payments`}
                className="flex items-center justify-between gap-4 rounded-card bg-secondary px-5 py-4 font-bold text-on-secondary transition hover:brightness-95"
              >
                {finance.pending_count === 1
                  ? "1 payment is waiting for you to verify"
                  : `${finance.pending_count} payments are waiting for you to verify`}
                <span aria-hidden>→</span>
              </Link>
            )}

            <StatGrid>
              <StatCard
                label="Occupancy"
                value={`${occupancy.occupancy_rate}%`}
                hint={`${occupancy.available_beds} of ${occupancy.total_beds} beds free`}
                icon={FaBed}
              />
              <StatCard label="Active residents" value={residents.active} icon={FaUsers} />
              <StatCard
                label="Payments received"
                value={formatMoney(finance.verified_amount)}
                hint={`${formatMoney(finance.outstanding_from_current_residents)} outstanding`}
                icon={FaWallet}
              />
              <StatCard label="Open complaints" value={open_complaints} icon={FaComments} />
            </StatGrid>

            <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
              <SectionCard title="Beds by block">
                <Occupancy data={occupancy} />
              </SectionCard>
              <SectionCard title="Recent activity">
                {recent_activity.length ? (
                  <ul className="space-y-4">
                    {recent_activity.slice(0, 6).map((item) => (
                      <li key={item.id} className="flex gap-3 text-sm">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                        <div className="min-w-0">
                          <p className="font-semibold">{item.action}</p>
                          <p className="break-words text-xs text-on-surface-variant">
                            {[item.actor_email, formatDateTime(item.created_at)]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-on-surface-variant">
                    Bookings, payments and changes will show here.
                  </p>
                )}
              </SectionCard>
            </div>
          </>
        )}
      </QueryView>
    </>
  );
}
