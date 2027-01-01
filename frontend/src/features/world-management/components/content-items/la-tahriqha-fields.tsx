"use client";

import { Flame, Plus, Star, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  LA_TAHRIQHA_CORRECT_COUNT,
  LA_TAHRIQHA_DISTRACTOR_COUNT,
  LA_TAHRIQHA_TYPED_MIN_KEYS,
  laTahriqhaTypedKeyRows,
  parseLaTahriqhaNameKeys,
  type LaTahriqhaInputMode,
  type LaTahriqhaFormState,
} from "../../services/content-item-form.service";

/**
 * Authoring one dish and its eight cards.
 *
 * The split is the whole balance — five that belong in the dish, three that
 * plausibly could — so this editor makes the running count the loudest thing on
 * screen rather than leaving the author to count rows. Marking a card correct is
 * a toggle on the row itself, because "which five" is the decision being made
 * and it should read as one list, not as two.
 *
 * Authoring order is not presentation order: the runtime shuffles the eight
 * before anybody sees them, so an author may keep the correct ones together
 * without handing the room the answer.
 */
export interface LaTahriqhaPantryOption {
  key: string;
  label: string;
}

/**
 * A list of keys whose pick is refused instead of burning. They are pantry keys
 * (a misspelling would let the ingredient burn), so they are picked, not typed.
 * The form keeps them as one «، » line, so save and reload are unchanged.
 */
function RefusedKeyPicker({
  title,
  itemLabel,
  addLabel,
  testId,
  line,
  pantry,
  onChange,
}: {
  title: string;
  itemLabel: string;
  addLabel: string;
  testId: string;
  line: string | undefined;
  pantry: LaTahriqhaPantryOption[];
  onChange: (line: string) => void;
}) {
  const keys = parseLaTahriqhaNameKeys(line);
  const save = (next: string[]) =>
    onChange(next.filter((key) => key.trim()).join("، "));
  return (
    <div className="space-y-2" data-testid={`${testId}s`}>
      <span className="block text-small font-semibold">{title}</span>
      {keys.map((key, index) => (
        <div key={index} className="flex items-center gap-2">
          <select
            value={key}
            onChange={(event) =>
              save(
                keys.map((current, position) =>
                  position === index ? event.target.value : current,
                ),
              )
            }
            aria-label={`${itemLabel} ${index + 1}`}
            data-testid={`${testId}-${index}`}
            className="h-10 w-full rounded-md border bg-background px-2 text-small"
          >
            {!pantry.some((option) => option.key === key) ? (
              <option value={key}>{key} (ليس في المكتبة)</option>
            ) : null}
            {pantry.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => save(keys.filter((_, position) => position !== index))}
            aria-label={`احذف ${itemLabel} ${index + 1}`}
            data-testid={`${testId}-remove-${index}`}
            className="grid size-9 shrink-0 place-items-center rounded-md border-2 border-border bg-muted text-muted-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
      <select
        value=""
        onChange={(event) => {
          if (event.target.value) save([...keys, event.target.value]);
        }}
        aria-label={addLabel}
        data-testid={`${testId}-add`}
        className="h-10 w-full rounded-md border bg-background px-2 text-small"
      >
        <option value="">{addLabel}…</option>
        {pantry
          .filter((option) => !keys.includes(option.key))
          .map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
      </select>
    </div>
  );
}

export function LaTahriqhaFields({
  value,
  onChange,
  pantry = [],
}: {
  value: LaTahriqhaFormState;
  onChange: (next: LaTahriqhaFormState) => void;
  /** The World's «مكوّن» library, for the typed-mode key pickers. */
  pantry?: LaTahriqhaPantryOption[];
}) {
  const mode: LaTahriqhaInputMode = value.inputMode ?? "cards";
  const typed = mode === "typed";
  const keys = laTahriqhaTypedKeyRows(value.ingredientKeys);
  const canRemoveKey = keys.length > LA_TAHRIQHA_TYPED_MIN_KEYS;
  const setMode = (next: LaTahriqhaInputMode) =>
    onChange({
      ...value,
      inputMode: next,
      ingredientKeys: next === "typed" ? keys : value.ingredientKeys,
    });
  const setKey = (index: number, key: string) =>
    onChange({
      ...value,
      ingredientKeys: keys.map((current, position) =>
        position === index ? key : current,
      ),
    });
  const addKey = () => onChange({ ...value, ingredientKeys: [...keys, ""] });
  const removeKey = (index: number) =>
    onChange({
      ...value,
      ingredientKeys: keys.filter((_, position) => position !== index),
    });
  const correct = value.ingredients.filter(
    (ingredient) => ingredient.correct,
  ).length;
  const distractors = value.ingredients.length - correct;
  const balanced =
    correct === LA_TAHRIQHA_CORRECT_COUNT &&
    distractors === LA_TAHRIQHA_DISTRACTOR_COUNT;

  const setIngredient = (
    index: number,
    patch: Partial<LaTahriqhaFormState["ingredients"][number]>,
  ) =>
    onChange({
      ...value,
      ingredients: value.ingredients.map((ingredient, position) =>
        position === index ? { ...ingredient, ...patch } : ingredient,
      ),
    });

  return (
    <section
      className="space-y-4 rounded-xl border p-4"
      data-testid="la-tahriqha-fields"
      dir="rtl"
    >
      <div>
        <h3 className="font-bold">لا تحرقها</h3>
        <p
          className="text-caption text-muted-foreground"
          data-testid="la-tahriqha-intro"
        >
          {typed ? (
            <>
              اللاعبون يشوفون اسم الطبق فقط ويكتبون المكوّنات. اختر كل مكوّنات
              الطبق الأساسية من المكتبة ({LA_TAHRIQHA_TYPED_MIN_KEYS} على الأقل)؛
              أي اختيار ليس منها يحرق الطبق.
            </>
          ) : (
            <>
              ثمانية مكوّنات لكل طبق: {LA_TAHRIQHA_CORRECT_COUNT} صحيحة و
              {LA_TAHRIQHA_DISTRACTOR_COUNT} محتملة غير صحيحة. الترتيب هنا
              للتحرير فقط — اللعبة تخلط المكوّنات قبل عرضها.
            </>
          )}
        </p>
      </div>

      <div className="flex gap-2" role="group" aria-label="طريقة الإجابة">
        {(
          [
            ["cards", "بطاقات"],
            ["typed", "اختيار من المكتبة"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            data-testid={`la-tahriqha-mode-${id}`}
            className={cn(
              "rounded-md border-2 px-3 py-1 text-small font-semibold",
              mode === id
                ? "border-brand-navy bg-brand-mint text-brand-navy"
                : "border-border bg-muted text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <label className="block space-y-1 text-small">
        <span className="font-semibold">اسم الطبق</span>
        <Input
          value={value.dishName}
          onChange={(event) =>
            onChange({ ...value, dishName: event.target.value })
          }
          placeholder="كبسة دجاج"
          data-testid="la-tahriqha-dish-name"
        />
      </label>

      <label className="block space-y-1 text-small">
        <span className="font-semibold">ملاحظة الطبق (اختيارية)</span>
        <Input
          value={value.dishNote}
          onChange={(event) =>
            onChange({ ...value, dishNote: event.target.value })
          }
          placeholder="الطريقة النجدية"
          data-testid="la-tahriqha-dish-note"
        />
      </label>

      <label className="block space-y-1 text-small">
        <span className="font-semibold">وقت الطبق بالثواني (اختياري)</span>
        <Input
          inputMode="numeric"
          value={value.timerSeconds}
          onChange={(event) =>
            onChange({ ...value, timerSeconds: event.target.value })
          }
          placeholder="اتركه فارغًا للوقت الافتراضي"
          data-testid="la-tahriqha-timer"
        />
      </label>

      {typed ? (
        <div className="space-y-2" data-testid="la-tahriqha-typed-fields">
          <span className="text-small font-semibold">
            كل مكوّنات الطبق الأساسية من مكتبة المكوّنات ({keys.length}، خمسة
            على الأقل)
          </span>
          <p className="text-caption text-muted-foreground">
            أي مكوّن منها يُحسب صحيحًا، وخمسة صحيحة تكمّل الطبق.
          </p>
          {keys.map((key, index) => (
            <div key={index} className="flex items-center gap-2">
              <select
                value={key}
                onChange={(event) => setKey(index, event.target.value)}
                aria-label={`المكوّن ${index + 1}`}
                data-testid={`la-tahriqha-key-${index}`}
                className="h-10 w-full rounded-md border bg-background px-2 text-small"
              >
                <option value="">اختر مكوّنًا…</option>
                {key && !pantry.some((option) => option.key === key) ? (
                  <option value={key}>{key}</option>
                ) : null}
                {pantry.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
              {canRemoveKey ? (
                <button
                  type="button"
                  onClick={() => removeKey(index)}
                  aria-label={`احذف المكوّن ${index + 1}`}
                  data-testid={`la-tahriqha-key-remove-${index}`}
                  className="grid size-9 shrink-0 place-items-center rounded-md border-2 border-border bg-muted text-muted-foreground"
                >
                  <X className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
          ))}
          <button
            type="button"
            onClick={addKey}
            data-testid="la-tahriqha-key-add"
            className="flex items-center gap-1 rounded-md border-2 border-border px-3 py-1 text-small font-semibold"
          >
            <Plus className="size-4" aria-hidden />
            أضف مكوّنًا
          </button>
          <RefusedKeyPicker
            title="مكوّنات مذكورة في اسم الطبق (اختيارية، من المكتبة)"
            itemLabel="مكوّن الاسم"
            addLabel="أضف مكوّنًا مذكورًا في الاسم"
            testId="la-tahriqha-name-key"
            line={value.nameKeys}
            pantry={pantry}
            onChange={(nameKeys) => onChange({ ...value, nameKeys })}
          />
          <RefusedKeyPicker
            title="مكوّنات موجودة أحيانًا وليست أساسية (تُرفض بدون حرق)"
            itemLabel="مكوّن غير أساسي"
            addLabel="أضف مكوّنًا غير أساسي"
            testId="la-tahriqha-extra-key"
            line={value.extraKeys}
            pantry={pantry}
            onChange={(extraKeys) => onChange({ ...value, extraKeys })}
          />
          <p className="text-caption text-muted-foreground">
            المكوّنات الأساسية (ملح، ماء، زيت…) والمذكورة في الاسم لا تدخل ضمن
            مكوّنات الطبق؛ الخادم يرفضها عند الحفظ.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-small font-semibold">المكوّنات</span>
            <span
              className={cn(
                "text-caption font-bold",
                balanced ? "rounded-md bg-brand-mint px-1.5 text-brand-navy" : "text-foreground",
              )}
              data-testid="la-tahriqha-balance"
            >
              {correct} صحيحة · {distractors} محتملة
            </span>
          </div>
          <ul className="space-y-2">
            {value.ingredients.map((ingredient, index) => (
              <li key={ingredient.localId} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setIngredient(index, { correct: !ingredient.correct })
                  }
                  aria-pressed={ingredient.correct}
                  aria-label={
                    ingredient.correct
                      ? "مكوّن صحيح — اضغط لجعله محتملًا"
                      : "مكوّن محتمل — اضغط لجعله صحيحًا"
                  }
                  data-testid={`la-tahriqha-correct-${index}`}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-md border-2",
                    ingredient.correct
                      ? "border-brand-navy bg-brand-mint text-brand-navy"
                      : "border-border bg-muted text-muted-foreground",
                  )}
                >
                  {ingredient.correct ? (
                    <Star className="size-4" aria-hidden />
                  ) : (
                    <Flame className="size-4" aria-hidden />
                  )}
                </button>
                <Input
                  value={ingredient.label}
                  onChange={(event) =>
                    setIngredient(index, { label: event.target.value })
                  }
                  placeholder={
                    ingredient.correct ? "مكوّن من الطبق" : "مكوّن محتمل"
                  }
                  data-testid={`la-tahriqha-ingredient-${index}`}
                />
              </li>
            ))}
          </ul>
          <p className="text-caption text-muted-foreground">
            المكوّن المحتمل هو الذي يظن اللاعبون أنه في الطبق وليس فيه — واحد منها
            يكفي ليحرق الطبق كاملًا.
          </p>
        </div>
      )}
    </section>
  );
}
