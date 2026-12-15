import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HostScreensBench } from "./bench";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <HostScreensBench />
    </Suspense>
  );
}
