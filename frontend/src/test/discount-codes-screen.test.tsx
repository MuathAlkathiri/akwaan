import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminDiscountCode } from "@/features/payments/admin/discount-codes.api";

const api = vi.hoisted(() => ({
  codes: {
    isPending: false,
    isError: false,
    data: [] as AdminDiscountCode[] | undefined,
    refetch: vi.fn(),
  },
  create: vi.fn(),
  setActive: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/payments/api/shop", () => ({
  useShopCatalogue: () => ({
    data: {
      packs: [
        { id: "one", tokens: 1, label: "مباراة وحدة", priceHalalas: 1200, priceRiyals: 12 },
        { id: "three", tokens: 3, label: "3 مباريات", priceHalalas: 2500, priceRiyals: 25 },
      ],
    },
  }),
}));
vi.mock("@/features/payments/admin/discount-codes.api", () => ({
  useDiscountCodes: () => api.codes,
  useCreateDiscountCode: () => ({
    mutate: api.create,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
  useSetDiscountCodeActive: () => ({ mutate: api.setActive, isPending: false }),
}));

import { DiscountCodesScreen } from "@/features/payments/admin/discount-codes-screen";

const code = (over: Partial<AdminDiscountCode> = {}): AdminDiscountCode => ({
  code: "AKWAAN20",
  percentOff: 20,
  packIds: [],
  maxRedemptions: 50,
  redeemedCount: 12,
  active: true,
  note: "حملة الإطلاق",
  ...over,
});

describe("discount codes screen", () => {
  beforeEach(() => {
    api.codes = { isPending: false, isError: false, data: [], refetch: vi.fn() };
    api.create.mockReset();
    api.setActive.mockReset();
  });

  it("lists codes in words: pack names, usage, and an Arabic status chip", () => {
    api.codes.data = [
      code(),
      code({ code: "TIKTOK15", packIds: ["three"], active: false, note: undefined }),
    ];
    render(<DiscountCodesScreen />);

    expect(screen.getByText("2 أكواد · 1 شغّالة · 24 استخدام")).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("كل الباقات")).toBeInTheDocument();
    expect(within(rows[1]).getByText("12 من 50")).toBeInTheDocument();
    expect(within(rows[1]).getByText("شغّال")).toHaveAttribute("data-tone", "ready");
    expect(within(rows[2]).getByText("3 مباريات")).toBeInTheDocument();
    expect(within(rows[2]).getByText("موقوف")).toHaveAttribute("data-tone", "neutral");
    expect(screen.queryByText("three")).toBeNull();
  });

  it("switches a code off without deleting it, as before", () => {
    api.codes.data = [code()];
    render(<DiscountCodesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "أوقف AKWAAN20" }));
    expect(api.setActive).toHaveBeenCalledWith({ code: "AKWAAN20", active: false });
  });

  it("filters by search and by status", () => {
    api.codes.data = [code(), code({ code: "TEST100", active: false, note: "للتجربة" })];
    render(<DiscountCodesScreen />);

    fireEvent.change(screen.getByRole("searchbox", { name: "ابحث بالكود أو الملاحظة" }), {
      target: { value: "test" },
    });
    expect(screen.queryByText("AKWAAN20")).toBeNull();
    expect(screen.getByText("TEST100")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.change(screen.getByRole("combobox", { name: "الحالة" }), {
      target: { value: "live" },
    });
    expect(screen.getByText("AKWAAN20")).toBeInTheDocument();
    expect(screen.queryByText("TEST100")).toBeNull();
  });

  it("shows the coral banner with a retry instead of the table when loading fails", () => {
    api.codes = { isPending: false, isError: true, data: undefined, refetch: vi.fn() };
    render(<DiscountCodesScreen />);

    expect(screen.getByRole("alert")).toHaveTextContent("ما قدرنا نجيب الأكواد.");
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "حاول مرة ثانية" }));
    expect(api.codes.refetch).toHaveBeenCalledTimes(1);
  });

  it("makes a code from the drawer with the same request as before", () => {
    render(<DiscountCodesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "+ كود جديد" }));

    const drawer = screen.getByRole("dialog", { name: "كود جديد" });
    expect(within(drawer).getByRole("button", { name: "كل الباقات" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const submit = within(drawer).getByRole("button", { name: "سوِّ الكود" });
    expect(submit).toBeDisabled();

    fireEvent.change(within(drawer).getByLabelText("الكود"), {
      target: { value: "akwaan20" },
    });
    fireEvent.change(within(drawer).getByLabelText("النسبة"), {
      target: { value: "20" },
    });
    expect(
      within(drawer).getByText("مثال: مباراة وحدة تصير 9.60 ريال بدل 12."),
    ).toBeInTheDocument();

    fireEvent.click(submit);
    expect(api.create).toHaveBeenCalledWith(
      { code: "AKWAAN20", percentOff: 20 },
      expect.any(Object),
    );
  });

  it("picking a pack replaces «كل الباقات», and picking it back clears the list", () => {
    render(<DiscountCodesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "+ كود جديد" }));
    const drawer = screen.getByRole("dialog");
    const all = within(drawer).getByRole("button", { name: "كل الباقات" });
    const three = within(drawer).getByRole("button", { name: "3 مباريات" });

    fireEvent.click(three);
    expect(three).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(all);
    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(three).toHaveAttribute("aria-pressed", "false");
  });

  it("fills the code field with a generated code", () => {
    render(<DiscountCodesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "+ كود جديد" }));
    const drawer = screen.getByRole("dialog");
    fireEvent.click(within(drawer).getByRole("button", { name: "ولّد كود" }));
    expect(
      (within(drawer).getByLabelText("الكود") as HTMLInputElement).value,
    ).toMatch(/^AKWAAN-[A-Z2-9]{4}$/);
  });
});
