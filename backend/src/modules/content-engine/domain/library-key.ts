import { subjectTokens } from './media-discovery';

/** A subject's name as a set of comparable words, order ignored. */
export function libraryKey(name: string): string {
  return [...new Set(subjectTokens(name))].sort().join(' ');
}

/** The keys of a named entry: one per name it answers to. */
export function namedEntryKeys(
  name: string,
  nameAr: string | null | undefined,
  aliases: readonly string[] | null | undefined,
): string[] {
  return [
    ...new Set(
      [name, nameAr ?? '', ...(aliases ?? [])].map(libraryKey).filter(Boolean),
    ),
  ];
}
