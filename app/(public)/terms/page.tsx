import type { Metadata } from "next";
import TextPage from "@/app/components/marketing/TextPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Terms" };

// Starter text that describes how booking works in the software.
// Each client should replace or extend it with their own rules before launch.
export default function TermsPage() {
  return (
    <TextPage
      title="Terms"
      sections={[
        [
          "Booking a bed",
          "You can hold one bed at a time. Rooms may be reserved for male or female students, and the system only lets you book a room that matches your profile.",
        ],
        [
          "Paying for your bed",
          "A booking holds your bed for a limited time, which is shown on your payments page. If no proof of payment is uploaded by then, the booking expires and the bed becomes available to others.",
        ],
        [
          "Confirmation",
          "Your bed is confirmed once hostel staff verify your payment. If a proof is rejected, you will see the reason and can upload another.",
        ],
        [
          "Your account",
          "Give accurate details and keep your password private. Uploading false payment proof can lead to your booking being rejected.",
        ],
        ["Questions", `Contact ${brand.contact.email} or call ${brand.contact.phone}.`],
      ]}
    />
  );
}
