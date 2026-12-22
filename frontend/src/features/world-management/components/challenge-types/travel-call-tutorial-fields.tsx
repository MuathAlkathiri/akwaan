"use client";

import { useId, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { TravelCallTutorialScenario } from "@/features/challenge-explainer";

export type TravelCallTutorialDraft = Omit<
  TravelCallTutorialScenario,
  "outcome"
>;
type Traveller = TravelCallTutorialDraft["travellers"][number];
type Word = TravelCallTutorialDraft["place"]["forbidden"][number];
type Point = { lat: number; lng: number };

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** «باريس = باريس، paris»: the word shown, then every spelling compared. */
const wordOf = (line: string): Word => {
  const [label = "", forms = ""] = line.split("=");
  const spellings = forms
    .split(/[،,]/)
    .map((form) => form.trim())
    .filter(Boolean);
  return {
    label: label.trim(),
    forms: spellings.length ? spellings : [label.trim()],
  };
};
const wordLine = ({ label, forms }: Word) =>
  forms.length === 1 && forms[0] === label
    ? label
    : `${label} = ${forms.join("، ")}`;

function Field({
  label,
  children,
}: {
  label: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1">
      <label
        htmlFor={id}
        className="block text-caption font-bold text-muted-foreground"
      >
        {label}
      </label>
      {children(id)}
    </div>
  );
}

/**
 * A box whose text is read into a value as it is typed. The text stays what was
 * typed, so an unfinished line or «48.» is not rewritten under the cursor.
 */
function ParsedField<T>({
  label,
  value,
  format,
  parse,
  onChange,
  rows,
  dir,
}: {
  label: string;
  value: T;
  format: (value: T) => string;
  parse: (text: string) => T;
  onChange: (value: T) => void;
  rows?: number;
  dir?: "ltr";
}) {
  const [text, setText] = useState(() => format(value));
  const props = {
    dir,
    value: text,
    onChange: (event: { target: { value: string } }) => {
      setText(event.target.value);
      onChange(parse(event.target.value));
    },
  };
  return (
    <Field label={label}>
      {(id) =>
        rows ? (
          <Textarea id={id} rows={rows} {...props} />
        ) : (
          <Input id={id} {...props} />
        )
      }
    </Field>
  );
}

function PointField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Point;
  onChange: (value: Point) => void;
}) {
  return (
    <ParsedField
      label={label}
      dir="ltr"
      value={value}
      format={({ lat, lng }) => `${lat}, ${lng}`}
      parse={(text) => {
        const [lat, lng] = text.split(",").map((part) => parseFloat(part));
        return { lat, lng };
      }}
      onChange={onChange}
    />
  );
}

/** The place, what each traveller wrote, and where each team put its pin. */
export function TravelCallTutorialFields({
  draft,
  onChange,
}: {
  draft: TravelCallTutorialDraft;
  onChange: (draft: TravelCallTutorialDraft) => void;
}) {
  const { place, travellers } = draft;
  const setPlace = (patch: Partial<typeof place>) =>
    onChange({ ...draft, place: { ...place, ...patch } });
  const setTraveller = (at: number, patch: Partial<Traveller>) =>
    onChange({
      ...draft,
      travellers: travellers.map((traveller, index) =>
        index === at ? { ...traveller, ...patch } : traveller,
      ),
    });
  const placeText = (
    key: "name" | "country" | "mapKey" | "photoUrl",
    label: string,
    dir?: "ltr",
  ) => (
    <Field label={label}>
      {(id) => (
        <Input
          id={id}
          dir={dir}
          value={place[key]}
          onChange={(event) => setPlace({ [key]: event.target.value })}
        />
      )}
    </Field>
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {placeText("name", "اسم المكان")}
        {placeText("country", "الدولة")}
        {placeText("mapKey", "معرّف الخريطة", "ltr")}
        <PointField
          label="موقع المكان (عرض، طول)"
          value={{ lat: place.lat, lng: place.lng }}
          onChange={setPlace}
        />
      </div>
      {placeText("photoUrl", "رابط الصورة", "ltr")}
      <ParsedField
        label="الكلمات الممنوعة، كلمة في كل سطر. لكتابات ثانية: باريس = باريس، paris"
        rows={5}
        value={place.forbidden}
        format={(words) => words.map(wordLine).join("\n")}
        parse={(text) => linesOf(text).map(wordOf)}
        onChange={(forbidden) => setPlace({ forbidden })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {travellers.map((traveller, index) => {
          const team = index === 0 ? "الفريق الأول" : "الفريق الثاني";
          return (
            <div
              key={traveller.team}
              className="space-y-2 rounded-lg border border-border p-2"
            >
              <ParsedField
                label={`رسائل ${team}`}
                rows={4}
                value={traveller.messages}
                format={(messages) => messages.join("\n")}
                parse={linesOf}
                onChange={(messages) => setTraveller(index, { messages })}
              />
              {index === 1 && (
                <Field label="الرسالة المحجوبة">
                  {(id) => (
                    <Input
                      id={id}
                      value={traveller.blocked ?? ""}
                      onChange={(event) =>
                        setTraveller(index, { blocked: event.target.value })
                      }
                    />
                  )}
                </Field>
              )}
              <PointField
                label={`دبوس ${team} (عرض، طول)`}
                value={traveller.pin}
                onChange={(pin) => setTraveller(index, { pin })}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
