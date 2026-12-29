import type { IconName } from "@/lib/icons";

export type BrandFont = "jakarta" | "inter" | "outfit";

export type IconText = { icon: IconName; title: string; description: string };

export type PaymentAccount = {
  /** e.g. "MTN Mobile Money" or "Bank transfer" */
  label: string;
  /** e.g. "024 000 0000" */
  number: string;
  accountName: string;
};

/** Everything that changes from one client to the next. */
export type Brand = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  /** Path to a logo in /public. Leave out to show the name with its initial. */
  logo?: string;
  academicYear: string;
  currency: { code: string; symbol: string; locale: string };

  /** The only colours you need to choose. Every other shade is derived in lib/theme.ts. */
  theme: {
    primary: string;
    secondary: string;
    tertiary: string;
    background: string;
    /** Corner roundness of cards. Buttons and inputs follow it. */
    radius: string;
    font: BrandFont;
  };

  contact: {
    address: string[];
    phone: string;
    hours: string;
    email: string;
  };

  /** Where students send their fees. Shown on the payment page. */
  paymentAccounts: PaymentAccount[];

  home: {
    image: string;
    title: string;
    text: string;
    banner?: string;
    facilities: IconText[];
  };

  about: {
    image: string;
    title: string;
    text: string;
    vision: string;
    reasons: IconText[];
    stats: { icon: IconName; value: string; label: string }[];
    team: { name: string; role: string; photo?: string }[];
  };
};
