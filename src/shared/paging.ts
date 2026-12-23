// Paging for lists shown inside a fixed-height card: there is no scrolling,
// so every list shows a page at a time with previous / next buttons.

export const pageCount = (total: number, size: number): number =>
  Math.max(1, Math.ceil(Math.max(0, total) / Math.max(1, size)));

export const clampPage = (page: number, total: number, size: number): number =>
  Math.min(Math.max(0, Math.floor(page)), pageCount(total, size) - 1);

export const pageSlice = <T>(
  list: readonly T[],
  page: number,
  size: number
): T[] => {
  const start = clampPage(page, list.length, size) * size;
  return list.slice(start, start + size);
};

export type Noun = { one: string; many: string };

/** "3 games", or "4–6 of 8 games" once the list needs more than one page. */
export const rangeLabel = (
  page: number,
  size: number,
  total: number,
  noun: Noun
): string => {
  if (total <= 0) return `No ${noun.many} yet`;
  const word = total === 1 ? noun.one : noun.many;
  if (total <= size) return `${total} ${word}`;
  const start = clampPage(page, total, size) * size;
  const end = Math.min(total, start + size);
  return `${start + 1}–${end} of ${total} ${word}`;
};
