import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { buildTheme } from "@/lib/theme";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Browser tab icon in the client's colours. */
export default function Icon() {
  const theme = buildTheme(brand) as Record<string, string>;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          fontSize: 40,
          fontWeight: 700,
          background: theme["--brand-primary"],
          color: theme["--brand-on-primary"],
        }}
      >
        {brand.shortName.charAt(0)}
      </div>
    ),
    size
  );
}
