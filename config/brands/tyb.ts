import type { Brand } from "./types";

export const tyb: Brand = {
  name: "TYB Hostel",
  shortName: "TYB",
  tagline: "Premium student living",
  description:
    "Modern, secure and community-focused student accommodation. View rooms, book a bed and manage your stay online.",
  academicYear: "2026/27",
  currency: { code: "GHS", symbol: "GH₵", locale: "en-GH" },

  theme: {
    primary: "#006D77",
    secondary: "#F9A826",
    tertiary: "#83C5BE",
    background: "#F8F9FA",
    radius: "1rem",
    font: "jakarta",
  },

  contact: {
    address: ["123 University Road", "Accra, Ghana", "Building C, Admin Block"],
    phone: "+233 (0) 30 123 4567",
    hours: "Mon-Fri, 8am - 5pm",
    email: "support@tybhostel.edu.gh",
  },

  // Add the hostel's real accounts here, for example:
  // { label: "MTN Mobile Money", number: "024 000 0000", accountName: "TYB Hostel" },
  paymentAccounts: [],

  home: {
    image: "/Hero.jpg",
    title: "Your Academic Journey Starts Here",
    text: "Experience modern, secure, and community-focused student accommodation designed to support your studies and lifestyle.",
    banner:
      "Limited spots left for the 2026/27 academic year. Secure your room today.",
    facilities: [
      {
        icon: "wifi",
        title: "High-Speed WiFi",
        description:
          "Reliable internet for seamless studying, research, and entertainment.",
      },
      {
        icon: "shield",
        title: "24/7 Security",
        description:
          "Round-the-clock security and controlled access to keep residents safe.",
      },
      {
        icon: "book",
        title: "Quiet Study Rooms",
        description:
          "Dedicated spaces for focused studying, assignments, and academic work.",
      },
      {
        icon: "laundry",
        title: "On-site Laundry",
        description:
          "Convenient laundry facilities available within the hostel.",
      },
    ],
  },

  about: {
    image: "/Hero.jpg",
    title: "Beyond Just a Place to Stay",
    text: "Providing a focused, community-driven environment tailored for student success and wellbeing.",
    vision:
      "We believe that environment shapes outcome. Our mission is to combine modern, comfortable facilities with a supportive atmosphere designed for academic focus and personal growth.",
    reasons: [
      {
        icon: "bed",
        title: "Modern Living",
        description: "Thoughtfully designed rooms balancing privacy with comfort.",
      },
      {
        icon: "shield",
        title: "Secure Environment",
        description:
          "Security and controlled access that give residents and parents peace of mind.",
      },
      {
        icon: "book",
        title: "Academic Focus",
        description:
          "Quiet study zones, fast internet, and an atmosphere that respects academic work.",
      },
      {
        icon: "users",
        title: "Vibrant Community",
        description:
          "Engaging common areas and organized events to build lasting connections.",
      },
    ],
    stats: [
      { icon: "bed", value: "500+", label: "Beds" },
      { icon: "shield", value: "24/7", label: "Security" },
      { icon: "wifi", value: "1Gbps", label: "High-speed WiFi" },
      { icon: "coffee", value: "3", label: "Cafeterias" },
    ],
    team: [
      { name: "Sarah Jenkins", role: "Warden" },
      { name: "David Chen", role: "Facilities Director" },
      { name: "Amina Patel", role: "Student Experience" },
    ],
  },
};
