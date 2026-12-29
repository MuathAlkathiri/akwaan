import { trialPackById } from "@/features/solo-trial/packs";
import { readResultCode } from "@/features/solo-trial/result-link";
import { resultLinkCard } from "@/features/solo-trial/result-link-card";

/** The picture a result link shows. Only for a result the pack can end with. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ packId: string; result: string }> },
): Promise<Response> {
  const { packId, result: code } = await params;
  const pack = trialPackById(packId);
  const result = pack && readResultCode(pack, code);
  if (!result) return new Response(null, { status: 404 });
  return resultLinkCard(result);
}
