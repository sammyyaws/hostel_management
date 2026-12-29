"use client";

import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { FaExclamationTriangle, FaInbox } from "react-icons/fa";
import { apiErrorMessage } from "@/lib/apiError";
import { Button } from "./Button";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-control bg-surface-container-high ${className}`} />
  );
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function EmptyState({
  title,
  text,
  icon: Icon = FaInbox,
  action,
}: {
  title: string;
  text?: string;
  icon?: IconType;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-xl text-primary-ink">
        <Icon aria-hidden />
      </span>
      <h3 className="mt-4 font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-on-surface-variant">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon={FaExclamationTriangle}
      title="This could not be loaded"
      text={apiErrorMessage(error)}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}

export function Alert({
  tone = "error",
  children,
}: {
  tone?: "error" | "info" | "success" | "warning";
  children: ReactNode;
}) {
  const styles = {
    error: "bg-error-container text-on-error-container",
    info: "bg-info-container text-on-info-container",
    success: "bg-success-container text-on-success-container",
    warning: "bg-warning-container text-on-warning-container",
  };
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-control px-4 py-3 text-sm font-medium ${styles[tone]}`}
    >
      {children}
    </div>
  );
}
