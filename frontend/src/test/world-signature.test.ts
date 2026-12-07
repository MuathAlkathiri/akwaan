import { describe, expect, it } from "vitest";
import { worldSignatureFromScopes } from "@/features/worlds/utils/world-signature";
import type { PlayableScope } from "@/features/worlds/types";

const slot = (challengeTypeSlug: string, family: string, displayName: string) => ({
  slotKey: `slot-${challengeTypeSlug}`,
  challengeTypeSlug,
  family,
  displayName,
  sortOrder: 0,
});

const scope = (...usableSlots: PlayableScope["usableSlots"]): PlayableScope => ({
  id: "s",
  worldId: "w",
  name: "نطاق",
  slug: "s",
  sortOrder: 0,
  readyContentItemCount: 3,
  usableSlots,
});

describe("a World's own challenge comes from its Scopes' signature slot", () => {
  it("names the signature slot, never a shared one", () => {
    expect(
      worldSignatureFromScopes([
        scope(slot("read-your-opponent", "ryo", "اقرأ خصمك"), slot("odd-piece", "signature", "القطعة الدخيلة")),
      ]),
    ).toBe("القطعة الدخيلة");
  });

  it("takes the name most Scopes use when they disagree", () => {
    expect(
      worldSignatureFromScopes([
        scope(slot("combo", "signature", "كومبو")),
        scope(slot("combo", "signature", "الكومبو")),
        scope(slot("combo", "signature", "الكومبو")),
      ]),
    ).toBe("الكومبو");
  });

  it("answers nothing for no Scopes, no signature slot, or a retired mechanic", () => {
    expect(worldSignatureFromScopes(undefined)).toBeUndefined();
    expect(worldSignatureFromScopes([scope(slot("closest", "coop", "مين أقرب"))])).toBeUndefined();
    expect(worldSignatureFromScopes([scope(slot("rakkibha", "signature", "ركّبها"))])).toBeUndefined();
  });
});
