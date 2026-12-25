import { BidiText } from "@/components/akwaan/bidi-text";
import { UnderlinedWord, splitKeyWord } from "./key-word-title";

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
      {rest && <BidiText>{rest}</BidiText>}
      {rest && /\s$/.test(rest) ? " " : null}
      <UnderlinedWord tone={tone}>
        <BidiText>{mark}</BidiText>
      </UnderlinedWord>
    </>
  );
}
