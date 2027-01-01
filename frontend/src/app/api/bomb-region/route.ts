import { placeFromHeaders } from "@/features/bomb/regions";

/**
 * The first guess of a visitor's region, for «قنبلة أكوان». It reads the two
 * location headers and answers one name; nothing is stored and nothing logged.
 */
export function GET(request: Request): Response {
  return Response.json(
    { region: placeFromHeaders(request.headers) },
    { headers: { "cache-control": "private, no-store" } },
  );
}
