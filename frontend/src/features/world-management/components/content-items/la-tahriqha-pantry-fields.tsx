"use client";

import { useAnswerAliases } from "@/features/answer-aliases/api";
import type { LaTahriqhaFormState } from "../../services/content-item-form.service";
import { LaTahriqhaFields } from "./la-tahriqha-fields";

/**
 * The dish editor wired to the World's «مكوّن» library. The query lives here,
 * not in the form, so it only runs while لا تحرقها is the selected mechanic.
 */
export function LaTahriqhaPantryFields({
  worldId,
  value,
  onChange,
}: {
  worldId: string;
  value: LaTahriqhaFormState;
  onChange: (next: LaTahriqhaFormState) => void;
}) {
  const { data: aliases = [] } = useAnswerAliases(worldId, {
    scopeId: "",
    kind: "ingredient",
  });
  const pantry = aliases
    .filter((alias) => alias.kind === "ingredient")
    .map((alias) => ({
      key: alias.canonicalKey,
      label: alias.forms[0] ?? alias.canonicalKey,
    }));
  return <LaTahriqhaFields value={value} onChange={onChange} pantry={pantry} />;
}
