import type { Metadata } from "next";
import PaymentList from "@/app/components/portal/payments/PaymentList";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <PaymentList />;
}
