import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as api from "@/features/content-engine-review/api";
import { MediaLibraryPanel } from "@/features/content-engine-review/media-library-panel";
import type { MediaLibraryEntry } from "@/features/content-engine-review/types";

const entry = (over: Partial<MediaLibraryEntry> = {}): MediaLibraryEntry => ({
  id: "entry-1",
  name: "Leicester City F.C.",
  nameAr: "ليستر سيتي",
  aliases: [],
  kind: "club-or-brand-mark",
  asset: { url: "/uploads/x.png", mimetype: "image/png", width: 600, height: 600, sha256: "a" },
  createdByEmail: "admin@example.test",
  createdAt: null,
  ...over,
});

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MediaLibraryPanel />
    </QueryClientProvider>,
  );
}

describe("Media library panel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("says the library is empty before anything is uploaded", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
    renderPanel();
    expect(await screen.findByTestId("media-library-empty")).toBeInTheDocument();
  });

  it("lists what is in the library, by its Arabic name", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([entry()]);
    renderPanel();
    const card = await screen.findByTestId("media-library-entry");
    expect(within(card).getByText("ليستر سيتي")).toBeInTheDocument();
    expect(within(card).getByText("Leicester City F.C.")).toBeInTheDocument();
    expect(within(card).getByText("شعار نادي أو علامة")).toBeInTheDocument();
  });

  it("says where each picture came from and how many questions show it", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([
      entry({ id: "up", uses: 0 }),
      entry({
        id: "kept",
        uses: 3,
        approval: { subject: "Leicester City F.C.", worldKey: "football", scopeKey: "premier-league" },
      }),
      entry({ id: "uncounted" }),
    ]);
    renderPanel();
    const origins = await screen.findAllByTestId("media-library-origin");
    expect(origins.map((origin) => origin.textContent)).toEqual([
      "رفع · ما استُخدمت",
      "من اعتماد · في 3 أسئلة",
      "رفع",
    ]);
  });

  it("uploads a picture under the names given, as a crest unless told otherwise", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
    const add = vi.spyOn(api, "addMediaLibraryEntry").mockResolvedValue(entry());
    renderPanel();
    const submit = await screen.findByRole("button", { name: "أضف للمكتبة" });
    // Nothing to send yet.
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText("Leicester City F.C."), {
      target: { value: "Leicester City F.C." },
    });
    fireEvent.change(screen.getByPlaceholderText("ليستر سيتي"), {
      target: { value: "ليستر سيتي" },
    });
    const file = new File(["png"], "crest.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("ملف صورة للمكتبة"), { target: { files: [file] } });
    fireEvent.click(submit);
    await waitFor(() =>
      expect(add).toHaveBeenCalledWith(
        { name: "Leicester City F.C.", nameAr: "ليستر سيتي", aliases: "", kind: "club-or-brand-mark" },
        file,
      ),
    );
  });

  it("explains a refused duplicate in plain words", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
    vi.spyOn(api, "addMediaLibraryEntry").mockRejectedValue(
      Object.assign(new Error("conflict"), {
        response: { status: 409, data: { code: "MEDIA_LIBRARY_SUBJECT_EXISTS", message: "exists" } },
      }),
    );
    renderPanel();
    fireEvent.change(await screen.findByPlaceholderText("Leicester City F.C."), {
      target: { value: "Leicester City FC" },
    });
    fireEvent.change(screen.getByLabelText("ملف صورة للمكتبة"), {
      target: { files: [new File(["png"], "c.png", { type: "image/png" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "أضف للمكتبة" }));
    expect(await screen.findByTestId("media-library-error")).toHaveTextContent(
      "هذا الاسم موجود في المكتبة",
    );
  });

  it("deletes an entry only after the Admin confirms", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([entry()]);
    const remove = vi.spyOn(api, "removeMediaLibraryEntry").mockResolvedValue({ id: "entry-1" });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPanel();
    const card = await screen.findByTestId("media-library-entry");
    fireEvent.click(within(card).getByRole("button", { name: "حذف" }));
    expect(remove).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(within(card).getByRole("button", { name: "حذف" }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith("entry-1"));
  });

  it("imports a car-photo ZIP with progress state and renders Arabic summary and rejected reasons", async () => {
    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([]);
    let resolveImport!: (value: {
      imported: number;
      duplicates: number;
      rejected: Array<{ file: string; reason: string }>;
      tagged: Array<{
        file: string;
        identityKey: string;
        view: "exterior-front";
        visibleParts: string[];
      }>;
    }) => void;
    const importSpy = vi.spyOn(api, "importVehiclePhotosZip").mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveImport = resolve;
        }),
    );

    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "صور السيارات" }));
    expect(await screen.findByTestId("vehicle-photos-panel")).toBeInTheDocument();

    const zipFile = new File(["PK"], "cars.zip", { type: "application/zip" });
    fireEvent.change(screen.getByLabelText("ملف ZIP لصور السيارات"), {
      target: { files: [zipFile] },
    });

    expect(await screen.findByTestId("vehicle-import-progress")).toBeInTheDocument();
    expect(importSpy).toHaveBeenCalledWith(zipFile);

    resolveImport({
      imported: 2,
      duplicates: 1,
      rejected: [
        {
          file: "lot.jpg",
          reason: "not a single car main subject — dealership lineup",
        },
        {
          file: "readme.txt",
          reason: "Unsupported file format (only jpg, jpeg, png, webp allowed)",
        },
      ],
      tagged: [
        {
          file: "f150.jpg",
          identityKey: "ford-f-150-13th-gen",
          view: "exterior-front",
          visibleParts: ["front-grille", "headlights-pair"],
        },
      ],
    });

    const summary = await screen.findByTestId("vehicle-import-summary");
    expect(summary).toHaveTextContent("تم استيراد 2 صورة");
    expect(summary).toHaveTextContent("مكررة: 1");
    expect(summary).toHaveTextContent("مرفوضة: 2");
    expect(summary).toHaveTextContent("lot.jpg");
    expect(summary).toHaveTextContent("ليست صورة حقيقية لسيارة واحدة كعنصر رئيسي");
    expect(summary).toHaveTextContent("صيغة الملف غير مدعومة");
  });

  it("renders vehicle photo grid labels in Arabic, dims rejected cards, and deletes via existing route", async () => {
    const taggedCar = entry({
      id: "veh-1",
      name: "vehicle-photo:1111111111111111",
      nameAr: null,
      kind: "vehicle-photo",
      asset: { url: "/uploads/f150.jpg", mimetype: "image/jpeg", width: 1200, height: 800, sha256: "1" },
      vehicle: {
        make: "Ford",
        model: "F-150",
        generation: "13th gen",
        yearFrom: 2015,
        yearTo: 2020,
        identityKey: "ford-f-150-13th-gen",
        view: "exterior-front",
        visibleParts: ["front-grille", "headlights-pair"],
        tagStatus: "tagged",
        tagReason: "Clear front photo.",
        taggedBy: "vision",
        taggedAt: "2026-12-07T00:00:00.000Z",
      },
    });
    const interiorCar = entry({
      id: "veh-2",
      name: "vehicle-photo:2222222222222222",
      nameAr: null,
      kind: "vehicle-photo",
      asset: { url: "/uploads/cockpit.jpg", mimetype: "image/jpeg", width: 1200, height: 800, sha256: "2" },
      vehicle: {
        make: "Porsche",
        model: "911",
        generation: "992",
        yearFrom: 2019,
        yearTo: 2024,
        identityKey: "porsche-911-992",
        view: "interior-cockpit",
        visibleParts: ["steering-wheel", "gear-selector"],
        tagStatus: "tagged",
        tagReason: "Interior cockpit.",
        taggedBy: "vision",
        taggedAt: "2026-12-07T00:00:00.000Z",
      },
    });
    const rejectedCar = entry({
      id: "veh-3",
      name: "vehicle-photo:3333333333333333",
      nameAr: null,
      kind: "vehicle-photo",
      asset: { url: "/uploads/bad.jpg", mimetype: "image/jpeg", width: 800, height: 600, sha256: "3" },
      vehicle: {
        make: "",
        model: "",
        generation: null,
        yearFrom: null,
        yearTo: null,
        identityKey: "",
        view: null,
        visibleParts: [],
        tagStatus: "rejected",
        tagReason: "car could not be identified",
        taggedBy: "vision",
        taggedAt: "2026-12-07T00:00:00.000Z",
      },
    });

    vi.spyOn(api, "listMediaLibrary").mockResolvedValue([taggedCar, interiorCar, rejectedCar]);
    const remove = vi.spyOn(api, "removeMediaLibraryEntry").mockResolvedValue({ id: "veh-1" });
    vi.spyOn(window, "confirm").mockReturnValue(true);

    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "صور السيارات" }));

    const cards = await screen.findAllByTestId("vehicle-photo-entry");
    expect(cards).toHaveLength(3);

    expect(within(cards[0]).getByText("Ford F-150")).toBeInTheDocument();
    expect(within(cards[0]).getByText("13th gen · 2015–2020")).toBeInTheDocument();
    expect(within(cards[0]).getByText("الزاوية: من الأمام")).toBeInTheDocument();
    expect(within(cards[0]).getByText("الشبك الأمامي")).toBeInTheDocument();
    expect(within(cards[0]).getByText("الشمعات الأمامية")).toBeInTheDocument();

    expect(within(cards[1]).getByText("الزاوية: من الداخل")).toBeInTheDocument();
    expect(within(cards[1]).getByText("الدركسون")).toBeInTheDocument();
    expect(within(cards[1]).getByText("عصا القير")).toBeInTheDocument();

    expect(cards[2]).toHaveAttribute("data-rejected", "true");
    expect(within(cards[2]).getByTestId("vehicle-photo-reject-reason")).toHaveTextContent(
      "لم يمكن التعرّف على نوع أو موديل السيارة",
    );

    fireEvent.click(within(cards[0]).getByRole("button", { name: "حذف" }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith("veh-1"));
  });
});
