import type { Brand } from "./brands/types";
import { demo } from "./brands/demo";
import { tyb } from "./brands/tyb";

/**
 * One codebase, many clients.
 * Set NEXT_PUBLIC_BRAND in each client's deployment to one of these keys.
 */
const brands: Record<string, Brand> = { tyb, demo };

const key = process.env.NEXT_PUBLIC_BRAND || "tyb";

if (!brands[key]) {
  throw new Error(
    `NEXT_PUBLIC_BRAND is "${key}", but config/brand.ts only has: ${Object.keys(brands).join(", ")}`
  );
}

export const brand: Brand = brands[key];
