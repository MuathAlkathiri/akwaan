import { moreMatchesMailto } from "../contact";

/** «كلمنا» for more Matches, with the account's email already in the message. */
export function ContactLink({
  email,
  className,
  children,
}: {
  email?: string;
  /** Replaces the button look, where the link is part of something else. */
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={moreMatchesMailto(email)}
      data-testid="launch-allowance-contact"
      className={
        className ??
        "inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--look-lavender)] px-5 text-body font-bold text-[color:var(--look-ink)] no-underline transition-transform hover:-translate-y-0.5"
      }
    >
      {children}
    </a>
  );
}
