import type { ReactNode } from "react";
import PortalShell from "@/app/components/portal/PortalShell";

export default function Layout({ children }: { children: ReactNode }) {
  return <PortalShell portal="students">{children}</PortalShell>;
}
