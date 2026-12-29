import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
// Font files are only downloaded for the font the brand uses.
import "@fontsource-variable/inter";
import "@fontsource-variable/outfit";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import InlineScript from "@/app/components/layout/InlineScript";
import ToastProvider from "@/app/components/ui/Toast";
import { brand } from "@/config/brand";
import { buildThemeCss } from "@/lib/theme";
import { themeScript } from "@/lib/themeMode";
import StoreProvider from "@/providers/StoreProvider";

export const metadata: Metadata = {
  title: { default: `${brand.name} | ${brand.tagline}`, template: `%s | ${brand.name}` },
  description: brand.description,
};

export const viewport: Viewport = { themeColor: brand.theme.primary };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: buildThemeCss(brand) }} />
        <InlineScript html={themeScript} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <StoreProvider>
          <ToastProvider>{children}</ToastProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
