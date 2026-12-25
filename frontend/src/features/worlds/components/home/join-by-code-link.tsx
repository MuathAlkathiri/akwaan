"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";

/** Asks a home page that is already open to show its code box. */
export const JOIN_BY_CODE_EVENT = "akwaan:join-by-code";

/**
 * «ادخل بكود», for the site header. From another page it is a link to the home,
 * which reads the flag and opens its code box. On the home itself the box opens
 * in place: loading the page again would drop the Worlds already picked.
 */
export function JoinByCodeLink({
  className,
  onPress,
}: {
  className?: string;
  onPress?: () => void;
}) {
  const pathname = usePathname();
  const press = (event: MouseEvent) => {
    onPress?.();
    if (event.metaKey || event.ctrlKey || event.shiftKey || pathname !== "/")
      return;
    event.preventDefault();
    window.dispatchEvent(new Event(JOIN_BY_CODE_EVENT));
  };
  return (
    <Link href="/?join=1" onClick={press} className={className}>
      ادخل بكود
    </Link>
  );
}
