import { cn } from "@/lib/utils";
import { moreMatchesMailto } from "../contact";

/** «كلمنا» for more Matches, with the account's email already in the message. */
export function ContactLink({
  email,
  inline = false,
  children,
}: {
  email?: string;
  /** A plain link inside the home strip, rather than a button of its own. */
  inline?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={moreMatchesMailto(email)}
      data-testid="launch-allowance-contact"
      className={cn(
        "inline-flex min-h-11 items-center justify-center font-bold",
        inline
          ? "-my-2.5 ms-2 px-1 text-brand-purple underline underline-offset-[5px] transition-colors hover:text-brand-navy"
          : "rounded-full border-[3px] border-brand-navy bg-white px-5 text-body text-brand-navy no-underline transition-transform hover:-translate-y-0.5",
      )}
    >
      {children}
    </a>
  );
}
