import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NextSessionFollower } from "@/features/live-game-session/components/next-session-follower";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import type { ParticipantCredential } from "@/features/live-game-session/model";

const seat = {
  sessionId: "next",
  participantId: "p-next",
  credential: "next-credential",
  credentialExpiresAt: "2099-01-01T00:00:00.000Z",
  snapshot: {},
} as unknown as ParticipantCredential;

function mount(
  nextSessionId: string | undefined,
  follow: (credential: string) => Promise<ParticipantCredential>,
  onFollowed: (next: ParticipantCredential) => void,
) {
  const context = { snapshot: { sessionId: "old", nextSessionId } } as never;
  return render(
    <LiveSessionContext.Provider value={context}>
      <NextSessionFollower
        credential="old-credential"
        onFollowed={onFollowed}
        follow={follow}
      />
    </LiveSessionContext.Provider>,
  );
}

describe("a phone following the host into the next game", () => {
  it("stays put while no next game exists", () => {
    const follow = vi.fn();
    mount(undefined, follow, vi.fn());
    expect(follow).not.toHaveBeenCalled();
  });

  it("follows with its old credential and hands the new seat up", async () => {
    const follow = vi.fn().mockResolvedValue(seat);
    const onFollowed = vi.fn();
    mount("next", follow, onFollowed);
    await waitFor(() => expect(onFollowed).toHaveBeenCalledWith(seat));
    expect(follow).toHaveBeenCalledWith("old-credential");
  });

  it("tries once per next game, and stays where it is when that fails", async () => {
    const follow = vi.fn().mockRejectedValue(new Error("closed"));
    const onFollowed = vi.fn();
    const view = mount("next", follow, onFollowed);
    view.rerender(
      <LiveSessionContext.Provider
        value={
          { snapshot: { sessionId: "old", nextSessionId: "next" } } as never
        }
      >
        <NextSessionFollower
          credential="old-credential"
          onFollowed={onFollowed}
          follow={follow}
        />
      </LiveSessionContext.Provider>,
    );
    await waitFor(() => expect(follow).toHaveBeenCalledTimes(1));
    expect(onFollowed).not.toHaveBeenCalled();
  });
});
