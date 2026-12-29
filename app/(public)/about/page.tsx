import type { Metadata } from "next";
import Image from "next/image";
import { CallToAction, FeatureGrid, Section } from "@/app/components/marketing/Section";
import { LinkButton } from "@/app/components/ui/Button";
import { brand } from "@/config/brand";
import { icons } from "@/lib/icons";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  const { about } = brand;

  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {about.title}
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-on-surface-variant">{about.text}</p>
          <h2 className="mt-9 font-bold">Our vision</h2>
          <p className="mt-2 max-w-lg leading-7 text-on-surface-variant">{about.vision}</p>
        </div>
        <div className="relative h-72 overflow-hidden rounded-card shadow-lift sm:h-[420px]">
          <Image
            src={about.image}
            alt={brand.name}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      {about.stats.length > 0 && (
        <section className="bg-primary text-on-primary">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4">
            {about.stats.map((stat) => {
              const Icon = icons[stat.icon];
              return (
                <div key={stat.label} className="flex items-center gap-4">
                  <Icon className="shrink-0 text-3xl opacity-75" aria-hidden />
                  <div className="flex flex-col-reverse">
                    <dt className="text-sm opacity-85">{stat.label}</dt>
                    <dd className="text-2xl font-extrabold">{stat.value}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <Section title={`Why choose ${brand.shortName}`}>
        <FeatureGrid items={about.reasons} />
      </Section>

      {about.team.length > 0 && (
        <Section title="Meet the management">
          <ul className="grid gap-4 sm:grid-cols-3">
            {about.team.map((person) => (
              <li key={person.name} className="flex items-center gap-4">
                {person.photo ? (
                  <Image
                    src={person.photo}
                    alt=""
                    width={64}
                    height={64}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed text-lg font-bold text-primary-ink"
                  >
                    {person.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </span>
                )}
                <div>
                  <p className="font-bold">{person.name}</p>
                  <p className="text-sm text-on-surface-variant">{person.role}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CallToAction title="Ready to join our community?">
        <LinkButton href="/rooms" variant="accent" size="lg">
          View available rooms
        </LinkButton>
      </CallToAction>
    </>
  );
}
