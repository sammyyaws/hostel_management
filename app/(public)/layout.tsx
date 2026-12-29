import type { ReactNode } from "react";
import Footer from "@/app/components/layout/Footer";
import Navbar from "@/app/components/layout/Navbar";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
