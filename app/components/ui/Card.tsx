import type { ReactNode } from "react";
import type { IconType } from "react-icons";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-card border border-outline-variant bg-surface-container-lowest shadow-card ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-on-surface-variant">{description}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function IconTile({ icon: Icon }: { icon: IconType }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-primary-fixed text-lg text-primary-ink">
      <Icon aria-hidden />
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: IconType;
}) {
  return (
    <Card className="flex items-start justify-between gap-3 p-4 sm:p-5">
      <div className="min-w-0">
        <p className="text-sm text-on-surface-variant">{label}</p>
        <p className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">{value}</p>
        {hint && <p className="mt-1 text-xs text-on-surface-variant">{hint}</p>}
      </div>
      <span className="hidden sm:block">
        <IconTile icon={icon} />
      </span>
    </Card>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</div>;
}

/** Label and value pairs. */
export function Details({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium text-on-surface-variant">{label}</dt>
          <dd className="mt-1 break-words text-sm font-semibold">{value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}
