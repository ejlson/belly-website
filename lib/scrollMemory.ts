/**
 * Remembers scroll positions by page (path + query), so back/forward can return to where
 * you were. Keeps the most recent `limit` pages; older ones fall back to the top.
 */
export function createScrollMemory(limit = 50) {
  const positions = new Map<string, number>();
  return {
    save(page: string, y: number) {
      positions.delete(page); // re-insert so the most recent page is last
      positions.set(page, y);
      if (positions.size > limit) positions.delete(positions.keys().next().value as string);
    },
    get(page: string): number | undefined {
      return positions.get(page);
    },
  };
}
