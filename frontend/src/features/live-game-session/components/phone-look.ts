/**
 * The new look's phone controls, shared by «من أول نغمة», «المرحلة» and
 * «القطها»: a gold button to press now, a white one beside it, a title and a
 * field. Heights stay with the screen that uses them.
 */
const PRESS =
  "box-border flex w-full flex-none items-center justify-center gap-3 rounded-[20px] font-normal text-[color:var(--look-ink)] transition-[transform,background-color] [font-family:var(--look-title-font)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100";

export const PHONE_GOLD = `${PRESS} bg-[var(--look-gold)]`;
export const PHONE_QUIET = `${PRESS} bg-white`;
export const PHONE_TITLE =
  "m-0 font-normal [font-family:var(--look-title-font)] [overflow-wrap:anywhere] [text-wrap:balance]";
export const PHONE_SOFT = "text-[color:var(--look-on-soft)]";
export const PHONE_FIELD =
  "box-border w-full rounded-[18px] border-2 border-[color:var(--look-line)] bg-white px-5 font-play font-bold text-[color:var(--look-ink)] placeholder:font-medium placeholder:text-[color:var(--look-on-soft)] focus:outline-none focus-visible:border-[color:var(--look-gold-deep)]";
