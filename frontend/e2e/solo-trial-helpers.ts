import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Everything on screen is inside the screen, nothing covers anything else and
 * nothing needs scrolling.
 */
export async function look(page: Page, name: string) {
  // Past the stamp's entrance.
  await page.waitForTimeout(700);
  const outside = await page.evaluate(() => {
    const { innerWidth: width, innerHeight: height } = window;
    const problems: string[] = [];
    // What sits on a spot: a drawn box hides what is under it, letters hide
    // less, since a line has empty space above and below them.
    const hides = (node: Element): "box" | "letters" | null =>
      node.matches("button, input, img, svg, svg *") ||
      getComputedStyle(node).backgroundColor !== "rgba(0, 0, 0, 0)"
        ? "box"
        : node.textContent?.trim()
          ? "letters"
          : null;
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-testid=app-main] *",
    )) {
      if (node.closest("svg, [aria-hidden=true], .sr-only, audio")) continue;
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      const leaf =
        node.matches("button, a, input, img") ||
        [...node.childNodes].some(
          (child) => child.nodeType === 3 && child.textContent?.trim(),
        );
      if (
        leaf &&
        (box.top < -1 ||
          box.left < -1 ||
          box.bottom > height + 1 ||
          box.right > width + 1)
      )
        problems.push(`outside: ${node.textContent?.slice(0, 40)}`);
      else if (leaf) {
        // Lines of one paragraph may share a pixel or two.
        const block = node.closest("h1, h2, p, button, li") ?? node;
        // An inline box is as tall as its font, which can pass its paragraph.
        const area = block.getBoundingClientRect();
        const top = Math.max(box.top, area.top);
        const bottom = Math.min(box.bottom, area.bottom);
        for (const [inset, by] of [
          [3, "box"],
          [8, "letters"],
        ] as const)
          for (const y of [top + inset, bottom - inset]) {
            const over = document.elementFromPoint(box.left + box.width / 2, y);
            if (
              over &&
              !over.contains(node) &&
              !block.contains(over) &&
              hides(over) === by
            )
              problems.push(`covered: ${node.textContent?.slice(0, 40)}`);
          }
      }
      if (
        node.scrollHeight > node.clientHeight + 2 &&
        /auto|scroll/.test(getComputedStyle(node).overflowY)
      )
        problems.push(`scrolls: ${node.textContent?.slice(0, 40)}`);
    }
    if (document.documentElement.scrollHeight > height + 1)
      problems.push("the page scrolls");
    return problems;
  });
  if (process.env.TRIAL_SHOTS) {
    const { width } = page.viewportSize()!;
    await page.screenshot({
      path: `${process.env.TRIAL_SHOTS}/${width}-${name}.png`,
    });
  }
  expect.soft(outside, `${name} fits`).toEqual([]);
}

/** A tap by someone who has seen the screen: the trial drops a double tap. */
export async function tap(page: Page, target: string | RegExp | Locator) {
  const button =
    typeof target === "string" || target instanceof RegExp
      ? page.getByRole("button", { name: target })
      : target;
  await expect(button).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(400);
  await button.click();
}
