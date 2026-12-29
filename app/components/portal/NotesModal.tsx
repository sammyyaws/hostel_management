"use client";

import type { ComponentProps } from "react";
import FormTextarea from "../form/FormTextarea";
import FormikForm from "../form/FormikForm";
import SubmitButton from "../form/SubmitButton";
import Modal from "../ui/Modal";

/** Confirms an action and collects an optional note. */
export default function NotesModal({
  title,
  description,
  label,
  action,
  variant,
  onSubmit,
  onClose,
}: {
  title: string;
  description: string;
  label: string;
  action: string;
  variant?: ComponentProps<typeof SubmitButton>["variant"];
  onSubmit: (notes: string) => Promise<unknown>;
  onClose: () => void;
}) {
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <FormikForm
        initialValues={{ notes: "" }}
        onSubmit={async ({ notes }) => {
          await onSubmit(notes.trim());
          onClose();
        }}
      >
        <FormTextarea name="notes" label={label} rows={3} />
        <SubmitButton variant={variant} className="w-full">
          {action}
        </SubmitButton>
      </FormikForm>
    </Modal>
  );
}
