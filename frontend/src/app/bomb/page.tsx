import { BombPage } from "@/features/bomb/bomb-page";
import { bombMetadata } from "@/features/bomb/metadata";

export const metadata = bombMetadata("/bomb");

export default function Bomb() {
  return <BombPage />;
}
