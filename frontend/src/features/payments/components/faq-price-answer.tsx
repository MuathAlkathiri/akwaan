"use client";

import { useShopCatalogue } from "../api/shop";
import { priceAnswer } from "./price-answer";

/** The cost answer on the FAQ, with the shop's live prices once they arrive. */
export function FaqPriceAnswer() {
  const { data } = useShopCatalogue();
  return <>{priceAnswer(data)}</>;
}
