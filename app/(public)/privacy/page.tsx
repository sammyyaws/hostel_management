import type { Metadata } from "next";
import TextPage from "@/app/components/marketing/TextPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Privacy" };

// Starter text that describes what the software does.
// Each client should have it checked against their own local law before launch.
export default function PrivacyPage() {
  return (
    <TextPage
      title="Privacy"
      sections={[
        [
          "What we collect",
          "When you create an account we store your name, student ID, email, phone number and gender. You can add your programme, year of study and an emergency contact. We also keep your bookings, payment proofs, complaints and room history.",
        ],
        [
          "Why we need it",
          "We use these details to match you to a suitable room, confirm your payment, contact you about your stay and respond to complaints.",
        ],
        [
          "Who can see it",
          `Managers and porters at ${brand.name} can see your details so they can run the hostel. Other students cannot.`,
        ],
        [
          "Questions or changes",
          `You can update most details from your profile. To ask about your information, or to have it corrected or removed, email ${brand.contact.email}.`,
        ],
      ]}
    />
  );
}
