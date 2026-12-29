"use client";

import type { ReactNode } from "react";
import { Card } from "../ui/Card";
import { ErrorState, PageSkeleton } from "../ui/States";

/** Loading, error and loaded states for one API request. */
export default function QueryView<T>({
  query,
  children,
}: {
  query: { data?: T; error?: unknown; refetch: () => unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={query.refetch} />
      </Card>
    );
  }
  return <PageSkeleton />;
}
