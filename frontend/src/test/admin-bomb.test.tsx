import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));
vi.mock("@/lib/api/client", () => ({ default: api }));

import { BombPanel } from "@/features/bomb/admin-panel";

const counts = {
  open: 175,
  catch: 150,
  right: 90,
  wrong: 40,
  late: 20,
  "throw-stranger": 50,
  "throw-friend": 30,
  "link-open": 25,
  "mini-press": 17,
  share: 3,
};
const report = (patch = {}) => ({
  enabled: false,
  days: [{ day: "2027-01-02", exploded: 60, longest: 14, counts }],
  names: [
    { turnId: "t1", name: "فهد", at: "2027-01-02T18:00:00Z", role: "lost" },
    { turnId: "t2", name: "نوف", at: "2027-01-02T17:00:00Z", role: "threw" },
  ],
  ...patch,
});
const answer = (data: object) => api.get.mockResolvedValue({ data: { data } });
const show = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <BombPanel />
    </QueryClientProvider>,
  );

describe("the bomb in Admin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.put.mockResolvedValue({});
    api.delete.mockResolvedValue({});
    answer(report());
  });

  it("switches the page on, and shows what the server then says", async () => {
    show();
    const power = await screen.findByRole("switch", { name: "صفحة القنبلة" });
    expect(power).toHaveAttribute("aria-checked", "false");
    answer(report({ enabled: true }));
    fireEvent.click(power);
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/admin/bomb/switch", {
        enabled: true,
      }),
    );
    await waitFor(() => expect(power).toHaveAttribute("aria-checked", "true"));
  });

  it("saves the post that results are replies to, and takes it away", async () => {
    show();
    const field = await screen.findByLabelText(/منشور X/);
    expect(field).toHaveValue("");
    const link = "https://x.com/playakwaan/status/123";
    fireEvent.change(field, { target: { value: ` ${link} ` } });
    answer(report({ postId: "123" }));
    fireEvent.click(screen.getByRole("button", { name: "احفظ منشور القنبلة" }));
    const clear = await screen.findByRole("button", {
      name: "شيل منشور القنبلة",
    });
    expect(api.put).toHaveBeenLastCalledWith("/admin/bomb/post", { link });
    expect(screen.getByLabelText(/منشور X/)).toHaveValue(
      "https://x.com/i/status/123",
    );
    fireEvent.click(clear);
    await waitFor(() =>
      expect(api.put).toHaveBeenLastCalledWith("/admin/bomb/post", {
        link: "",
      }),
    );
  });

  it("shows the day's numbers", async () => {
    show();
    const row = (await screen.findByText("2 يناير")).closest("tr")!;
    for (const number of ["200", "150", "90", "60", "14", "80", "17"])
      expect(row.textContent).toContain(number);
  });

  it("says so when there are no numbers", async () => {
    answer(report({ days: [], names: [] }));
    show();
    expect(await screen.findByText("ما فيه أرقام للحين.")).toBeInTheDocument();
    expect(screen.getByText("ما فيه أسماء للحين.")).toBeInTheDocument();
  });

  it("takes one name away", async () => {
    show();
    const clear = await screen.findByRole("button", { name: "شيل اسم فهد" });
    answer(report({ names: [] }));
    fireEvent.click(clear);
    await waitFor(() =>
      expect(api.delete).toHaveBeenCalledWith("/admin/bomb/names/t1"),
    );
    await waitFor(() => expect(screen.queryByText("فهد")).toBeNull());
  });
});
