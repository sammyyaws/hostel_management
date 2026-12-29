import type { Metadata } from "next";
import { FaClock, FaEnvelope, FaMapMarkerAlt, FaPhone } from "react-icons/fa";
import ContactForm from "@/app/components/marketing/ContactForm";
import { IconTile, SectionCard } from "@/app/components/ui/Card";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const { contact } = brand;
  const link = "font-semibold text-primary-ink hover:underline break-words";

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="text-4xl font-extrabold tracking-tight">Get in touch</h1>
      <p className="mt-3 max-w-xl text-on-surface-variant">
        Ask us about rooms, payments or your stay.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <SectionCard title="Send a message">
          <ContactForm />
        </SectionCard>

        <SectionCard title="Contact details">
          <ul className="space-y-6 text-sm">
            <li className="flex gap-4">
              <IconTile icon={FaMapMarkerAlt} />
              <address className="not-italic leading-6">
                {contact.address.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </li>
            <li className="flex items-center gap-4">
              <IconTile icon={FaPhone} />
              <a
                className={link}
                href={`tel:${contact.phone.replace(/\(0\)/, "").replace(/[^+\d]/g, "")}`}
              >
                {contact.phone}
              </a>
            </li>
            <li className="flex items-center gap-4">
              <IconTile icon={FaEnvelope} />
              <a className={link} href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </li>
            <li className="flex items-center gap-4">
              <IconTile icon={FaClock} />
              {contact.hours}
            </li>
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
