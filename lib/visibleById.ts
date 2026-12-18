/** Next keeps earlier pages in the document, hidden. Two chats can then share ids, so pick the one on screen. */
export function visibleById(id: string): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(`[id="${CSS.escape(id)}"]`)];
  return all.find((e) => e.getClientRects().length > 0) ?? all[0] ?? null;
}
