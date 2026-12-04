import { getMediaUrl } from "@/lib/api/media-url";
import { cn } from "@/lib/utils";
import type { World } from "../../types";

/** «عالم الأغاني» → «أ»: the word that names it, without «عالم» or «ال». */
export const worldInitial = (name: string) =>
  name.replace(/^عالم\s+/, "").replace(/^ال/, "").charAt(0);

/** A round navy-framed picture of the World, or its initial when it has none. */
export function WorldAvatar({
  world,
  size = "md",
}: {
  world: Pick<World, "name" | "icon" | "banner">;
  size?: "md" | "lg";
}) {
  const url = world.icon?.url ?? world.banner?.url;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex flex-none items-center justify-center overflow-hidden rounded-full border-2 border-brand-navy bg-brand-wash font-display font-extrabold text-brand-navy",
        size === "md" ? "size-11 text-xl" : "size-[72px] text-[34px]",
      )}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={getMediaUrl(url)} alt="" className="size-full object-cover" />
      ) : (
        worldInitial(world.name)
      )}
    </span>
  );
}
