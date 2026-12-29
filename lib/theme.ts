import type { CSSProperties } from "react";
import type { Brand, BrandFont } from "@/config/brands/types";

type Rgb = [number, number, number];

const WHITE = "#ffffff";
const INK = "#16201f";

const toRgb = (hex: string): Rgb => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new Error(`Brand colours must look like #006D77 (got "${hex}")`);
  }
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
};

const toHex = (rgb: number[]) =>
  "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/** Blend `amount` (0 to 1) of colour b into colour a. */
export const mix = (a: string, b: string, amount: number) => {
  const from = toRgb(a);
  const to = toRgb(b);
  return toHex(from.map((v, i) => v + (to[i] - v) * amount));
};

const luminance = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** White or a dark shade of the background, whichever is easier to read. */
const textOn = (background: string) => {
  const dark = mix(background, "#000000", 0.8);
  return contrast(WHITE, background) >= 4.5 ||
    contrast(WHITE, background) > contrast(dark, background)
    ? WHITE
    : dark;
};

/** Darken a colour until it can be read as text on a light background. */
const readable = (colour: string, background: string) => {
  let result = colour;
  for (let i = 0; i < 20 && contrast(result, background) < 4.6; i++) {
    result = mix(result, "#000000", 0.08);
  }
  return result;
};

const FONTS: Record<BrandFont, string> = {
  jakarta: "Plus Jakarta Sans Variable",
  inter: "Inter Variable",
  outfit: "Outfit Variable",
};

/** Turns the few brand colours into every shade the interface uses. */
export function buildTheme({ theme }: Brand): CSSProperties {
  const { primary, secondary, tertiary, background } = theme;
  const soft = (c: string) => mix(c, WHITE, 0.88);
  const deep = mix(primary, "#000000", 0.24);

  const status = (name: string, colour: string) => ({
    [name]: colour,
    [`on-${name}`]: textOn(colour),
    [`${name}-container`]: soft(colour),
    [`on-${name}-container`]: readable(colour, soft(colour)),
  });

  const tokens: Record<string, string> = {
    primary,
    "on-primary": textOn(primary),
    "primary-ink": readable(primary, soft(primary)),
    "primary-container": deep,
    "on-primary-container": textOn(deep),
    "primary-fixed": soft(primary),
    secondary,
    "on-secondary": textOn(secondary),
    "secondary-container": soft(secondary),
    "on-secondary-container": readable(secondary, soft(secondary)),
    tertiary,
    "on-tertiary": textOn(tertiary),

    surface: background,
    "surface-container-lowest": WHITE,
    "surface-container-low": mix(background, primary, 0.03),
    "surface-container": mix(background, primary, 0.06),
    "surface-container-high": mix(background, primary, 0.1),
    "on-surface": mix(INK, primary, 0.08),
    "on-surface-variant": readable(mix("#5b6968", primary, 0.1), background),
    outline: mix("#8a9695", primary, 0.1),
    "outline-variant": mix("#e1e6e6", primary, 0.06),

    ...status("success", "#15803d"),
    ...status("warning", "#b45309"),
    ...status("error", "#c0262d"),
    ...status("info", "#1d5fbf"),
  };

  return {
    ...Object.fromEntries(
      Object.entries(tokens).map(([name, value]) => [`--brand-${name}`, value])
    ),
    "--brand-radius": theme.radius,
    "--brand-font": `"${FONTS[theme.font]}"`,
  } as CSSProperties;
}
