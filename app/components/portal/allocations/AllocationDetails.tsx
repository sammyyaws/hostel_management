"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { formatDate, today } from "@/lib/format";
import { useGetAllocationQuery, useReleaseAllocationMutation } from "@/services/bookingsApi";
import Badge from "../../ui/Badge";
import { Button, LinkButton } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import NotesModal from "../NotesModal";
import QueryView from "../QueryView";
import { usePortalBase } from "../usePortalBase";

export default function AllocationDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const base = usePortalBase();
  const toast = useToast();
  const query = useGetAllocationQuery(id);
  const [release] = useReleaseAllocationMutation();
  const [releasing, setReleasing] = useState(false);

  return (
    <QueryView query={query}>
      {(item) => (
        <>
          <PageHeader
            title={item.student_name}
            description={`${item.room_code}, ${item.bed_label}`}
            back={{ href: `${base}/allocations`, label: "Allocations" }}
          >
            {item.status === "ACTIVE" && (
              <>
                <Button variant="outline" onClick={() => setReleasing(true)}>
                  Check out
                </Button>
                <LinkButton href={`${base}/allocations/${item.id}/reallocate`}>
                  Move to another bed
                </LinkButton>
              </>
            )}
          </PageHeader>
          <SectionCard title="Allocation details" action={<Badge>{item.status_display}</Badge>}>
            <Details
              items={[
                ["Student ID", item.student_number],
                ["Phone", item.student_phone],
                ["Room", item.room_code],
                ["Bed", item.bed_label],
                ["Block", item.block],
                ["Floor", item.floor],
                ["Allocated", formatDate(item.allocation_date)],
                ["Checked in", formatDate(item.check_in_date)],
                ["Allocated by", item.allocated_by_email],
                ["Notes", item.notes],
              ]}
            />
          </SectionCard>
          {releasing && (
            <NotesModal
              title={`Check out ${item.student_name}?`}
              description="Their stay ends today and the bed becomes free for someone else."
              label="Notes (optional)"
              action="Check out"
              variant="danger"
              onClose={() => setReleasing(false)}
              onSubmit={async (notes) => {
                await release({ id: item.id, notes, check_out_date: today() }).unwrap();
                toast.success(`${item.student_name} checked out`);
              }}
            />
          )}
        </>
      )}
    </QueryView>
  );
}
