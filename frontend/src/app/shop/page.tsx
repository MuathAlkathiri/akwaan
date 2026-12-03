import { Suspense } from "react";
import type { Metadata } from "next";
import { Shop } from "@/features/payments/components/shop";

export const metadata: Metadata = {
  title: "المتجر",
  description:
    // No figures here: the prices live in one place (the backend catalogue),
    // and a copy in the page description is how Google kept showing
    // 15 / 60 / 150 after they changed.
    "أسعار باقات مباريات أكوان: مباراة وحدة، أو 3، أو 6 مباريات. تدفع مرة وحدة، بلا اشتراك ولا تجديد تلقائي.",
};

export default function ShopPage() {
  // `useSearchParams` inside the shop reads the charge a player comes back
  // with, and Next needs the boundary for it.
  return (
    <Suspense fallback={null}>
      <Shop />
    </Suspense>
  );
}
