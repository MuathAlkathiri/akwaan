import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ default: api }));

import { OwnerTasteScreen } from "@/features/owner-taste/owner-taste-screen";

const PATH = "/admin/content-engine/taste";
const SAVED_AT = "2026-12-26T10:00:00.000Z";
const world = (patch: Record<string, unknown> = {}) => ({
  worldKey: "food",
  name: "عالم الأكل",
  text: "بسيط ويناسب العايلة.",
  saved: true,
  updatedAt: SAVED_AT,
  previous: [{ text: "ملاحظة أقدم", updatedBy: null, updatedAt: null }],
  accepted: 40,
  rejected: 12,
  favourites: 3,
  mostlyRejected: [{ mechanicKey: "closest", name: "أسعار المطاعم", rejected: 9, decided: 10 }],
  recentFavourites: [{ candidateId: "c1", question: "وش يجي مع الكبسة؟", familyName: "أطباق" }],
  ...patch,
});
const every = {
  worldKey: "all",
  text: "سؤال مباشر بجملة وحدة.",
  saved: false,
  updatedAt: null,
  previous: [],
};

const open = (worlds: unknown[] = [world()]) => {
  api.get.mockImplementation(async (url: string) => ({
    data: {
      data:
        url === PATH
          ? { every, worlds }
          : { worlds: [], scopes: [], mechanics: [{ mechanicKey: "closest", name: "مين أقرب" }] },
    },
  }));
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <OwnerTasteScreen />
    </QueryClientProvider>,
  );
};
const cardOf = async (name: string) => within(await screen.findByRole("region", { name }));

describe("ذوقي", () => {
  beforeEach(() => {
    api.get.mockReset();
    api.put.mockReset().mockResolvedValue({ data: {} });
    api.patch.mockReset().mockResolvedValue({ data: {} });
  });
  afterEach(cleanup);

  it("shows each World's note, numbers and mostly rejected kinds", async () => {
    open();
    expect((await cardOf("كل العوالم")).getByText("سؤال مباشر بجملة وحدة.")).toBeInTheDocument();
    const food = await cardOf("عالم الأكل");
    expect(food.getByText("بسيط ويناسب العايلة.")).toBeInTheDocument();
    for (const [label, value] of [["قبلت", "40"], ["رفضت", "12"], ["عجبك", "3"]])
      expect(food.getByText(label).parentElement).toHaveTextContent(value);
    expect(await food.findByText("أسعار المطاعم، مين أقرب: رفضت 9 من 10")).toBeInTheDocument();
  });

  it("saves an edited note, naming the one it replaces", async () => {
    open();
    const food = await cardOf("عالم الأكل");
    fireEvent.click(food.getByRole("button", { name: "عدّل" }));
    const box = food.getByRole("textbox", { name: "ملاحظة عالم الأكل" });
    expect(box).toHaveValue("بسيط ويناسب العايلة.");
    fireEvent.change(box, { target: { value: "أكلات نعرفها" } });
    fireEvent.click(food.getByRole("button", { name: "حفظ" }));
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(`${PATH}/food`, {
        text: "أكلات نعرفها",
        updatedAt: SAVED_AT,
      }),
    );
    await waitFor(() => expect(food.queryByRole("textbox")).toBeNull());
  });

  it("keeps what was typed and says why it was not saved", async () => {
    api.put.mockRejectedValue({
      response: { status: 409, data: { message: "الملاحظة تغيّرت قبل حفظك. حدّث الصفحة وعدّلها." } },
    });
    open();
    const food = await cardOf("عالم الأكل");
    fireEvent.click(food.getByRole("button", { name: "عدّل" }));
    fireEvent.change(food.getByRole("textbox"), { target: { value: "جديد" } });
    fireEvent.click(food.getByRole("button", { name: "حفظ" }));
    expect(await food.findByRole("alert")).toHaveTextContent("الملاحظة تغيّرت قبل حفظك");
    expect(food.getByRole("textbox")).toHaveValue("جديد");
  });

  it("puts an older note back in the box, to be saved", async () => {
    open();
    const food = await cardOf("عالم الأكل");
    fireEvent.click(food.getByRole("button", { name: "رجّعها" }));
    expect(food.getByRole("textbox")).toHaveValue("ملاحظة أقدم");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("takes «عجبني» off a question", async () => {
    open();
    const food = await cardOf("عالم الأكل");
    fireEvent.click(food.getByRole("button", { name: "شيل «عجبني» عن: وش يجي مع الكبسة؟" }));
    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/admin/content-engine/candidates/c1/favourite", {
        favourite: false,
      }),
    );
    await waitFor(() => expect(api.get.mock.calls.filter(([url]) => url === PATH)).toHaveLength(2));
  });

  it("asks for a note where there is none, and says when nothing loads", async () => {
    open([world({ text: "", saved: false, updatedAt: null, previous: [], mostlyRejected: [], recentFavourites: [] })]);
    const food = await cardOf("عالم الأكل");
    expect(food.getByText("ما كتبت ملاحظة لهذا العالم.")).toBeInTheDocument();
    expect(food.queryByText("أنواع ترفضها غالبًا")).toBeNull();
    cleanup();
    api.get.mockRejectedValue(new Error("x"));
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <OwnerTasteScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("ما قدرنا نجيب ذوقك.")).toBeInTheDocument();
  });
});
