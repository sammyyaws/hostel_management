import type { Brand } from "./types";
import { tyb } from "./tyb";

/**
 * A made-up client that shows how little has to change.
 * Copy this file for each new client, then add it to config/brand.ts.
 */
export const demo: Brand = {
  ...tyb,
  name: "Maple Court Residence",
  shortName: "Maple Court",
  tagline: "Student homes, done right",
  theme: {
    primary: "#4F46E5",
    secondary: "#FB7185",
    tertiary: "#C7D2FE",
    background: "#FAFAFC",
    radius: "0.5rem",
    font: "inter",
  },
  contact: {
    address: ["1 Example Street"],
    phone: "000 000 0000",
    hours: "Mon-Fri, 9am - 4pm",
    email: "hello@example.com",
  },
  about: { ...tyb.about, team: [], stats: [] },
};
