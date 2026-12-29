"use client";

import { useParams } from "next/navigation";
import { formatDate, formatDateTime } from "@/lib/format";
import { useUser } from "@/lib/hooks";
import { useGetStaffMemberQuery, useUpdateStaffMutation } from "@/services/adminApi";
import Badge from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Details, SectionCard } from "../../ui/Card";
import PageHeader from "../../ui/PageHeader";
import { useToast } from "../../ui/Toast";
import QueryView from "../QueryView";
import StaffForm from "./StaffForm";

export default function StaffDetails() {
  const id = Number(useParams<{ id: string }>().id);
  const toast = useToast();
  const user = useUser();
  const query = useGetStaffMemberQuery(id);
  const [update, { isLoading }] = useUpdateStaffMutation();

  return (
    <QueryView query={query}>
      {(staff) => {
        const active = staff.status === "ACTIVE";
        const isSelf = staff.email === user?.email;
        return (
          <>
            <PageHeader
              title={staff.full_name}
              description={staff.position_display}
              back={{ href: "/admin/settings", label: "Staff" }}
            >
              {!isSelf && (
                <Button
                  variant="outline"
                  loading={isLoading}
                  onClick={() =>
                    update({ id, status: active ? "INACTIVE" : "ACTIVE" })
                      .unwrap()
                      .then(
                        () => toast.success(active ? "Access removed" : "Access restored"),
                        toast.error
                      )
                  }
                >
                  {active ? "Remove access" : "Restore access"}
                </Button>
              )}
            </PageHeader>
            <SectionCard title="Account" action={<Badge>{staff.status_display}</Badge>}>
              <Details
                items={[
                  ["Added", formatDate(staff.created_at)],
                  ["Last signed in", formatDateTime(staff.last_login)],
                ]}
              />
            </SectionCard>
            {isSelf ? (
              <p className="text-sm text-on-surface-variant">
                This is your own account. Ask another manager to change it.
              </p>
            ) : (
              <SectionCard title="Edit details">
                <StaffForm
                  staff={staff}
                  onSave={async (values) => {
                    await update({ id, ...values }).unwrap();
                    toast.success("Staff details saved");
                  }}
                />
              </SectionCard>
            )}
          </>
        );
      }}
    </QueryView>
  );
}
