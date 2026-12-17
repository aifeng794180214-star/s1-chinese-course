interface ClipItem {
  id: string;
  text: string;
}

const clipByText = new Map<string, string>();
const missingClips = new Set<string>();

export function registerClips(items: ClipItem[]) {
  clipByText.clear();
  for (const item of items) clipByText.set(item.text, item.id);
}

export function markClipMissing(text: string) {
  const id = clipByText.get(text);
  if (id) missingClips.add(id);
}

/** Relative URL for a sentence that has a generated clip and has not 404'd. */
export function clipUrl(text: string): string | null {
  const id = clipByText.get(text);
  if (!id || missingClips.has(id)) return null;
  return `audio/${id}.mp3`;
}
