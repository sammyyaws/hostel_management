import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { buildTokens } from "@/lib/theme";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Browser tab icon in the client's colours. */
export default function Icon() {
  const tokens = buildTokens(brand, "light");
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
          background: tokens.primary,
          color: tokens["on-primary"],
        }}
      >
        {brand.shortName.charAt(0)}
      </div>
    ),
    size
  );
}
