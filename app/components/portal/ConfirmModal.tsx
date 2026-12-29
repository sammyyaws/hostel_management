"use client";

import { useState } from "react";
import { apiErrorMessage } from "@/lib/apiError";
import { Button } from "../ui/Button";
import Modal from "../ui/Modal";
import { Alert } from "../ui/States";

/** For actions that cannot be undone. Stays open and explains if it fails. */
export default function ConfirmModal({
  title,
  description,
  action,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  action: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Button variant="danger" className="w-full" loading={busy} onClick={confirm}>
          {action}
        </Button>
      </div>
    </Modal>
  );
}
