import type { ReactNode } from "react";
import type { IconText } from "@/config/brands/types";
import { icons } from "@/lib/icons";
import { Card, IconTile } from "../ui/Card";

export function Section({
  title,
  text,
  action,
  children,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h2 className="text-balance text-3xl font-extrabold tracking-tight">{title}</h2>
          {text && <p className="mt-3 text-on-surface-variant">{text}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FeatureGrid({ items }: { items: IconText[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.title} className="p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
          <IconTile icon={icons[item.icon]} />
          <h3 className="mt-5 font-bold">{item.title}</h3>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">{item.description}</p>
        </Card>
      ))}
    </div>
  );
}

export function CallToAction({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-6 rounded-card bg-primary p-8 text-on-primary sm:p-12 md:flex-row md:items-center">
        <h2 className="max-w-lg text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        {children}
      </div>
    </section>
  );
}
