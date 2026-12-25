import { cn } from "@/lib/utils";
import styles from "./home-scene.module.css";

export interface SceneDrawing {
  /** Which of the stylesheet's own motions the drawing uses. */
  kind: string;
  /** What is inside the `<svg>`: static markup from this folder, never data. */
  drawing: string;
}

/**
 * One drawn moment of a challenge. Mount it with a new `key` to play its
 * motion again; under reduced motion it stands in its last state.
 */
export function HomeScene({
  scene,
  className,
}: {
  scene: SceneDrawing;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 600 300"
      aria-hidden="true"
      data-kind={scene.kind}
      className={cn(styles.scene, className)}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: scene.drawing }}
    />
  );
}
