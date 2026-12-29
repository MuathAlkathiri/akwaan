import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useReplyPost } from "./use-reply-post";

afterEach(() => {
  vi.unstubAllGlobals();
});

const answer = (body: unknown, ok = true) => {
  const fetcher = vi.fn().mockResolvedValue({ ok, json: async () => body });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
};
const settled = async (needed = true) => {
  const view = renderHook(() => useReplyPost("games-1", needed));
  await act(async () => undefined);
  await act(async () => undefined);
  return view.result;
};

describe("the post a pack's results are replies to", () => {
  it("is the one the server names", async () => {
    const fetcher = answer({ data: { postId: "123" } });
    const result = await settled();
    await waitFor(() => expect(result.current).toBe("123"));
    expect(fetcher.mock.calls[0][0]).toMatch(/\/trial-reply-posts\/games-1$/);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("is not asked for before it is needed", async () => {
    const fetcher = answer({ data: { postId: "123" } });
    expect((await settled(false)).current).toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    ["none is set", { data: { postId: null } }, true],
    ["the server refuses", { data: { postId: "123" } }, false],
    ["the answer is not a number", { data: { postId: "1&text=x" } }, true],
    ["the answer is empty", null, true],
  ])("is nothing when %s", async (_name, body, ok) => {
    answer(body, ok);
    expect((await settled()).current).toBeUndefined();
  });

  it("is nothing when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await settled()).current).toBeUndefined();
  });
});
