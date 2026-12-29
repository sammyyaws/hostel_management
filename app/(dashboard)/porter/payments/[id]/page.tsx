import type { Metadata } from "next";
import PaymentDetails from "@/app/components/portal/payments/PaymentDetails";

export const metadata: Metadata = { title: "Payment" };

export default function Page() {
  return <PaymentDetails />;
}
