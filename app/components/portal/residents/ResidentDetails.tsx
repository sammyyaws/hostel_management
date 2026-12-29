"use client";

import { useParams } from "next/navigation";
import { formatDate, formatMoney, humanise } from "@/lib/format";
import { useGetResidentQuery, useSetResidentStatusMutation } from "@/services/bookingsApi";
import Badge from "../../ui/Badge";
import { Button, LinkButton } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

export default function ResidentDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const toast = useToast();
  const query = useGetResidentQuery(id);
  const [setStatus, { isLoading }] = useSetResidentStatusMutation();

  return (
    <QueryView query={query}>
      {(person) => {
        const suspended = person.status === "SUSPENDED";
        return (
          <>
            <PageHeader
              title={person.full_name}
              description={person.student_number}
              back={{ href: `${base}/residents`, label: "Residents" }}
            >
              {(person.status === "ACTIVE" || suspended) && (
                <Button
                  variant="outline"
                  loading={isLoading}
                  onClick={() =>
                    setStatus({ id, status: suspended ? "ACTIVE" : "SUSPENDED" })
                      .unwrap()
                      .then(
                        () =>
                          toast.success(suspended ? "Resident reactivated" : "Resident suspended"),
                        toast.error
                      )
                  }
                >
                  {suspended ? "Reactivate" : "Suspend"}
                </Button>
              )}
              {person.allocation && (
                <LinkButton href={`${base}/allocations/${person.allocation.id}`}>
                  View allocation
                </LinkButton>
              )}
            </PageHeader>
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <SectionCard title="Personal details" action={<Badge>{person.status_display}</Badge>}>
                <Details
                  items={[
                    ["Email", person.email],
                    ["Phone", person.phone],
                    ["Gender", person.gender && humanise(person.gender)],
                    ["Programme", person.program],
                    ["Emergency contact", person.emergency_contact],
                    ["Checked in", formatDate(person.check_in_date)],
                    ["Checked out", formatDate(person.check_out_date)],
                  ]}
                />
              </SectionCard>
              <SectionCard
                title="Room and payment"
                action={person.payment && <Badge>{person.payment.label}</Badge>}
              >
                {person.allocation ? (
                  <Details
                    items={[
                      ["Room", person.allocation.room_code],
                      ["Bed", person.allocation.bed_label],
                      ["Block", person.allocation.block],
                      ["Total fee", formatMoney(person.payment?.total_amount)],
                      ["Paid", formatMoney(person.payment?.amount_paid)],
                      ["Outstanding", formatMoney(person.payment?.balance)],
                    ]}
                  />
                ) : (
                  <p className="text-sm text-on-surface-variant">No bed at the moment.</p>
                )}
              </SectionCard>
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
