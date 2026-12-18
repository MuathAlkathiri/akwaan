import { spokenMatches } from "@/features/entitlements/spoken-matches";
import type { ShopCatalogue } from "../api/shop";
import { riyals } from "./pack-card";

const OPENING =
  "كل حساب جديد له مباراة مجانية، وإذا حطيت كود BETA تاخذ مباراتين زيادة لفترة محدودة.";
const CLOSING =
  "بدون اشتراك ولا تجديد تلقائي. اللي يحتاج مباريات هو المضيف بس، وباقي اللاعبين ينضمون بدون أي رسوم.";

/**
 * What Akwaan costs, in one paragraph.
 *
 * The figures come from GET /payments/packs only. Without it (the structured
 * data, the first paint, a failed request) the answer points at the shop
 * rather than quoting a price that may have changed.
 */
export function priceAnswer(catalogue?: ShopCatalogue): string {
  const packs = [...(catalogue?.packs ?? [])].sort(
    (left, right) => left.tokens - right.tokens,
  );
  if (packs.length === 0) {
    return `${OPENING} وأسعار الباقات كلها في صفحة «الأسعار»، ${CLOSING}`;
  }
  const prices = packs
    .map((pack) => `${spokenMatches(pack.tokens)} بـ${riyals(pack.priceRiyals)} ريال`)
    .join("، و");
  const lead = catalogue?.selling ? "والأسعار" : "ولما ينفتح الشراء";
  return `${OPENING} ${lead}: ${prices}، ${CLOSING}`;
}
