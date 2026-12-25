import { Suspense } from "react";
import { Shop } from "@/features/payments/components/shop";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/shop");

export default function ShopPage() {
  // `useSearchParams` inside the shop reads the charge a player comes back
  // with, and Next needs the boundary for it.
  return (
    <Suspense fallback={null}>
      <Shop />
    </Suspense>
  );
}
