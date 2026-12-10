import { Suspense } from "react";
import { notFound } from "next/navigation";
import { QassaAtharPreview } from "./preview";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <QassaAtharPreview />
    </Suspense>
  );
}
