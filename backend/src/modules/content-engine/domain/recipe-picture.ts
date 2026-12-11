/**
 * The recipe compositor's one contract: what a recipe picture shows, in any
 * game. A Scope supplies an item-icon dataset and a layout; the engine plans
 * the recipe and the hidden spot before the model is asked, and the
 * compositor draws this.
 *
 *  - `minecraft-crafting-grid`: nine cells row by row, the result slot (D-127).
 *  - `combine-row`: two or three items, plus signs, an arrow and the result
 *    (Resident Evil item combining).
 */
export type RecipeLayoutKey = 'minecraft-crafting-grid' | 'combine-row';

export interface RecipePicture {
  layout: RecipeLayoutKey;
  /** Item ids in the layout's order; null is an empty cell. */
  cells: Array<string | null>;
  result: string;
  /** Stack size printed on the result where the layout prints one. */
  count: number;
  /** The asked spot: a cell index, or the result. */
  hidden: number | 'result';
  /** A caption the layout prints, where it prints one (the game's title). */
  title?: string;
}

/** The items a picture draws, so a missing icon refuses it before any work. */
export function drawnItems(picture: RecipePicture): string[] {
  const items = picture.cells.filter(
    (item, index): item is string => item !== null && index !== picture.hidden,
  );
  if (picture.hidden !== 'result') items.push(picture.result);
  return items;
}
