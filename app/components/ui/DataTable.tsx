"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FaChevronRight } from "react-icons/fa";
import { Button } from "./Button";
import { Card } from "./Card";
import { EmptyState } from "./States";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  /** The first column is the card's title on phones; this one sits beside it. */
  badge?: boolean;
};

const PAGE_SIZE = 10;

/** A table on larger screens and a list of cards on phones. */
export default function DataTable<T extends { id: number }>({
  rows,
  columns,
  href,
  empty = "Nothing here yet",
  emptyText,
}: {
  rows: T[];
  columns: Column<T>[];
  href?: (row: T) => string;
  empty?: string;
  emptyText?: string;
}) {
  const [wanted, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(wanted, pages);
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!rows.length) {
    return (
      <Card>
        <EmptyState title={empty} text={emptyText} />
      </Card>
    );
  }

  const [title, ...rest] = columns;
  const badge = rest.find((column) => column.badge);
  const fields = rest.filter((column) => !column.badge);

  return (
    <Card className="overflow-hidden">
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-outline-variant bg-surface-container-low text-xs text-on-surface-variant">
          <tr>
            {columns.map((column) => (
              <th key={column.header} className="px-5 py-3.5 font-semibold">
                {column.header}
              </th>
            ))}
            {href && (
              <th className="w-12">
                <span className="sr-only">Open</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {visible.map((row) => (
            <tr key={row.id} className="transition hover:bg-surface-container-low">
              {columns.map((column, index) => (
                <td key={column.header} className="px-5 py-4 align-middle">
                  {index === 0 && href ? (
                    <Link href={href(row)} className="font-semibold hover:text-primary-ink">
                      {column.cell(row)}
                    </Link>
                  ) : (
                    column.cell(row)
                  )}
                </td>
              ))}
              {href && (
                <td className="pr-4">
                  <Link
                    href={href(row)}
                    aria-label="Open details"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant hover:bg-primary-fixed hover:text-primary-ink"
                  >
                    <FaChevronRight size={12} />
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-outline-variant md:hidden">
        {visible.map((row) => {
          const body = (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 font-semibold">{title.cell(row)}</div>
                {badge?.cell(row)}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {fields.map((column) => (
                  <div key={column.header} className="min-w-0">
                    <dt className="text-xs text-on-surface-variant">{column.header}</dt>
                    <dd className="mt-0.5 break-words text-sm">{column.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            </>
          );
          return (
            <li key={row.id}>
              {href ? (
                <Link href={href(row)} className="block p-4 active:bg-surface-container">
                  {body}
                </Link>
              ) : (
                <div className="p-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <footer className="flex items-center justify-between gap-3 border-t border-outline-variant px-5 py-3 text-sm text-on-surface-variant">
        <span>
          {rows.length} {rows.length === 1 ? "result" : "results"}
        </span>
        {pages > 1 && (
          <span className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            {page} of {pages}
            <Button size="sm" variant="outline" disabled={page === pages} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </span>
        )}
      </footer>
    </Card>
  );
}
