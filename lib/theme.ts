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

/**
 * Darken (or, on a dark background, lighten) a colour until it reaches the
 * given contrast. 4.6 is comfortable for text, 3 is enough for shapes.
 */
const readable = (colour: string, background: string, target = 4.6) => {
  const towards = luminance(background) > 0.18 ? "#000000" : WHITE;
  let result = colour;
  for (let i = 0; i < 40 && contrast(result, background) < target; i++) {
    result = mix(result, towards, 0.08);
  }
  return result;
};

const FONTS: Record<BrandFont, string> = {
  jakarta: "Plus Jakarta Sans Variable",
  inter: "Inter Variable",
  outfit: "Outfit Variable",
};

export type Mode = "light" | "dark";

/** Turns the few brand colours into every shade the interface uses. */
export function buildTokens({ theme }: Brand, mode: Mode): Record<string, string> {
  const dark = mode === "dark";
  const { secondary, tertiary } = theme;

  // Dark mode backgrounds carry a hint of the client's main colour.
  const background = dark ? mix("#0c1110", theme.primary, 0.07) : theme.background;
  const card = dark ? mix("#151b1a", theme.primary, 0.09) : WHITE;
  const primary = dark ? readable(theme.primary, card, 3) : theme.primary;
  const deep = dark
    ? mix(theme.primary, "#000000", 0.68)
    : mix(theme.primary, "#000000", 0.24);
  const text = dark ? mix("#eef2f1", theme.primary, 0.03) : mix(INK, theme.primary, 0.08);

  const soft = (colour: string) => mix(colour, card, dark ? 0.82 : 0.88);
  const layer = (amount: number) =>
    dark ? mix(card, WHITE, amount) : mix(background, theme.primary, amount);

  const status = (name: string, colour: string) => {
    const base = readable(colour, card);
    return {
      [name]: base,
      [`on-${name}`]: textOn(base),
      [`${name}-container`]: soft(colour),
      [`on-${name}-container`]: readable(colour, soft(colour)),
    };
  };

  return {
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
    "surface-container-lowest": card,
    "surface-container-low": layer(0.03),
    "surface-container": layer(0.06),
    "surface-container-high": layer(0.1),
    "on-surface": text,
    "on-surface-variant": dark
      ? mix(text, background, 0.25)
      : readable(mix("#5b6968", primary, 0.1), layer(0.1)),
    outline: dark ? mix(text, background, 0.5) : mix("#8a9695", primary, 0.1),
    "outline-variant": dark ? layer(0.13) : mix("#e1e6e6", primary, 0.06),

    ...status("success", "#15803d"),
    ...status("warning", "#b45309"),
    ...status("error", "#c0262d"),
    ...status("info", "#1d5fbf"),
  };
}

/** The CSS variables for both modes. Used once, in app/layout.tsx. */
export function buildThemeCss(brand: Brand) {
  const variables = (mode: Mode) =>
    Object.entries(buildTokens(brand, mode))
      .map(([name, value]) => `--brand-${name}:${value};`)
      .join("");

  return [
    `:root{color-scheme:light;--brand-radius:${brand.theme.radius};--brand-font:"${FONTS[brand.theme.font]}";${variables("light")}}`,
    `:root[data-theme="dark"]{color-scheme:dark;${variables("dark")}}`,
  ].join("");
}
