import Image from "next/image";
import FeaturedRooms from "@/app/components/rooms/FeaturedRooms";
import { CallToAction, FeatureGrid, Section } from "@/app/components/marketing/Section";
import { LinkButton } from "@/app/components/ui/Button";
import { Card } from "@/app/components/ui/Card";
import { brand } from "@/config/brand";

const steps = [
  ["Choose your bed", "See which beds are free in each room and pick the one you want."],
  ["Upload your payment", "We hold the bed while you pay and send us your proof of payment."],
  ["Move in", "Once the hostel verifies your payment, the bed is yours."],
];

export default function HomePage() {
  const { home } = brand;

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Image
          src={home.image}
          alt=""
          fill
          preload
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
        <div className="mx-auto flex min-h-[560px] max-w-7xl flex-col justify-center px-4 py-20 text-white sm:px-6 lg:min-h-[640px]">
          <p className="font-semibold text-white/85">{brand.tagline}</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {home.title}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-white/90">{home.text}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/rooms" variant="accent" size="lg">
              Book a room
            </LinkButton>
            <LinkButton
              href="/about"
              size="lg"
              className="border border-white/40 bg-white/10 text-white backdrop-blur-sm"
            >
              About the hostel
            </LinkButton>
          </div>
        </div>
      </section>

      {home.banner && (
        <p className="bg-secondary px-4 py-3.5 text-center text-sm font-bold text-on-secondary">
          {home.banner}
        </p>
      )}

      <FeaturedRooms />

      <div className="border-y border-outline-variant bg-surface-container-low">
        <Section title="Everything you need to study and live well">
          <FeatureGrid items={home.facilities} />
        </Section>
      </div>

      <Section title="How booking works">
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(([title, text], index) => (
            <li key={title}>
              <Card className="h-full p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-bold text-on-primary">
                  {index + 1}
                </span>
                <h3 className="mt-5 font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-on-surface-variant">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </Section>

      <CallToAction title={`Find your room for ${brand.academicYear}`}>
        <LinkButton href="/rooms" variant="accent" size="lg">
          View rooms
        </LinkButton>
      </CallToAction>
    </>
  );
}
