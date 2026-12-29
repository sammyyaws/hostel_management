import type { Metadata } from "next";
import Accommodation from "@/app/components/portal/student/Accommodation";

export const metadata: Metadata = { title: "My room" };

export default function Page() {
  return <Accommodation />;
}
