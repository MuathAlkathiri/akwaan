import { TitleText, UnderlinedWord, splitKeyWord } from "./key-word-title";

/**
 * A headline's words with the gold line under its last one, for a row that
 * draws its own heading (`PlayTopRow`) or a call in the middle of a screen.
 */
export function UnderlinedTitle({
  text,
  tone = "inherit",
}: {
  text: string;
  tone?: "gold" | "inherit";
}) {
  const [rest, mark] = splitKeyWord(text);
  return (
    <>
      {/* `rest` ends with its own space. */}
      {rest && <TitleText>{rest}</TitleText>}
      <UnderlinedWord tone={tone}>
        <TitleText>{mark}</TitleText>
      </UnderlinedWord>
    </>
  );
}
