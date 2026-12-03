import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ScopeCard } from "@/features/world-management/components/scopes/scope-card";
import type { Scope } from "@/features/world-management/types";

/**
 * «ابغى في صفحة الادمن كل تحدي يبان كم سؤال فيه لكل سكوب» — 2026-12-01.
 *
 * The Scope total hides the case that matters: forty ready questions, and one
 * of its mechanics holding none. The board offers that position anyway, and
 * nothing on the page said so.
 */
const scope = (over: Partial<Scope> = {}): Scope =>
  ({
    id: "scope-1",
    worldId: "world-1",
    name: "دوري أبطال أوروبا",
    slug: "champions-league",
    excludedChallengeTypeIds: [],
    status: "ACTIVE",
    sortOrder: 0,
    contentItemCount: 40,
    readyContentItemCount: 40,
    readyByChallenge: [
      {
        challengeTypeId: "ct-ryo",
        challengeTypeSlug: "ryo",
        displayName: "اقرأ خصمك",
        ready: 31,
      },
      {
        challengeTypeId: "ct-bomb",
        challengeTypeSlug: "bomb",
        displayName: "القنبلة",
        ready: 0,
      },
    ],
    compatibility: {
      scopeId: "scope-1",
      usableSlots: [],
      excludedSlots: [],
      blockers: [],
      warnings: [],
    },
    ...over,
  }) as Scope;

const show = (value: Scope) =>
  render(<ScopeCard scope={value} onEdit={vi.fn()} onDelete={vi.fn()} />);

describe("ScopeCard — questions per challenge", () => {
  it("names every challenge with its own count", () => {
    show(scope());
    expect(screen.getByText("اقرأ خصمك")).toBeInTheDocument();
    expect(screen.getByText("31")).toBeInTheDocument();
    expect(screen.getByText("القنبلة")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  /** A zero is the reason this exists, so it has to be the one you see. */
  it("marks the empty challenge apart from the filled one", () => {
    show(scope());
    // The chip is the parent: the name sits in a span of its own inside it.
    const empty = screen.getByText("القنبلة").parentElement;
    const filled = screen.getByText("اقرأ خصمك").parentElement;
    expect(empty?.className).toContain("destructive");
    expect(filled?.className).not.toContain("destructive");
  });

  /** Counts must not reflow between renders. */
  it("sets the numbers in the one shared numeral utility", () => {
    show(scope());
    // `.akwaan-numeral` is tabular *and* LTR-isolated. `tabular-nums` on its
    // own gets the figures right and the direction wrong beside Arabic text,
    // and `copy-standards` refuses it for exactly that reason.
    expect(screen.getByText("31").className).toContain("akwaan-numeral");
  });

  it("shows nothing at all when the backend sends no breakdown", () => {
    show(scope({ readyByChallenge: undefined }));
    expect(screen.queryByText("اقرأ خصمك")).not.toBeInTheDocument();
  });
});
