"use client";

import { useCallback, useState } from "react";

/**
 * A question's picture. When `decoded` is handed over, that very element is put
 * on the page: a new `<img>` with the same address may ask the server again
 * before it paints, and the question's text would be up without its picture.
 */
export function BombPicture({
  url,
  alt,
  decoded,
  className,
  testId,
  onLoad,
  onError,
}: {
  url: string;
  alt: string;
  /** From `useBombMedia`; read once, when the picture first appears. */
  decoded: HTMLImageElement | undefined;
  className: string;
  testId?: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  const [element] = useState(decoded);
  const adopt = useCallback(
    (holder: HTMLSpanElement | null) => {
      if (!holder || !element) return;
      element.alt = alt;
      element.className = className;
      element.dataset.bombPicture = "";
      if (testId) element.dataset.testid = testId;
      holder.replaceChildren(element);
    },
    [alt, className, element, testId],
  );
  if (element) return <span ref={adopt} className="contents" />;
  return (
    // The backend serves managed game media directly; bypassing Next's
    // optimizer keeps the resolved API-origin URL identical for all clients.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      decoding="sync"
      data-bomb-picture=""
      {...(testId ? { "data-testid": testId } : {})}
      className={className}
      // A picture already in the cache can finish before React listens.
      ref={(image) => {
        if (image?.complete && image.naturalWidth > 0) onLoad?.();
      }}
      onLoad={onLoad}
      onError={onError}
    />
  );
}
