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
        "inline-flex min-h-11 items-center justify-center rounded-full border-[3px] border-brand-navy bg-white px-5 text-body font-bold text-brand-navy no-underline transition-transform hover:-translate-y-0.5"
      }
    >
      {children}
    </a>
  );
}
