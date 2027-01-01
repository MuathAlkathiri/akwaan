import { readBombResult } from "@/features/bomb/result-link";
import { bombResultCard } from "@/features/bomb/result-link-card";

/** The picture a result link shows. Only for a result a bomb can end with. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ result: string }> },
): Promise<Response> {
  const result = readBombResult((await params).result);
  return result ? bombResultCard(result) : new Response(null, { status: 404 });
}
