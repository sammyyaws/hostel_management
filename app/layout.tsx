import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
// Font files are only downloaded for the font the brand uses.
import "@fontsource-variable/inter";
import "@fontsource-variable/outfit";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import ToastProvider from "@/app/components/ui/Toast";
import { brand } from "@/config/brand";
import { buildTheme } from "@/lib/theme";
import StoreProvider from "@/providers/StoreProvider";

export const metadata: Metadata = {
  title: { default: `${brand.name} | ${brand.tagline}`, template: `%s | ${brand.name}` },
  description: brand.description,
};

export const viewport: Viewport = { themeColor: brand.theme.primary };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={buildTheme(brand)} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <StoreProvider>
          <ToastProvider>{children}</ToastProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
