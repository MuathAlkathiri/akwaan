/** What the old look wrote: navy outlines, hard shadows, rays, logo titles. */
export const BRUTAL_MARKS: readonly RegExp[] = [
  /border-brand-navy/,
  /stroke-brand-navy/,
  /shadow-\[\d+px_\d+px_0/,
  /WorldRays|data-world-ray/,
  /akwaan-logo-title/,
  /bg-brand-(mint|coral|lavender|gold)\b/,
];

/** The old look's marks still on a drawn screen. */
export function oldLookIn(container: HTMLElement): string[] {
  return BRUTAL_MARKS.filter((mark) => mark.test(container.innerHTML)).map(String);
}
