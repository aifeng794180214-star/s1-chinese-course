export type NarrationLang = 'yue' | 'cmn';

interface ClipItem {
  id: string;
  text: string;
}

const clipByText = new Map<string, string>();
const mandarinClipByText = new Map<string, string>();
const missingClips = new Set<string>();
const missingMandarinClips = new Set<string>();

export function registerClips(items: ClipItem[]) {
  clipByText.clear();
  for (const item of items) clipByText.set(item.text, item.id);
}

export function registerMandarinClips(items: ClipItem[]) {
  mandarinClipByText.clear();
  for (const item of items) mandarinClipByText.set(item.text, item.id);
}

export function markClipMissing(text: string) {
  const id = clipByText.get(text);
  if (id) missingClips.add(id);
}

export function markMandarinClipMissing(text: string) {
  const id = mandarinClipByText.get(text);
  if (id) missingMandarinClips.add(id);
}

/** 粵語例句音檔相對路徑；缺檔或 404 過就回 null。 */
export function clipUrl(text: string): string | null {
  const id = clipByText.get(text);
  if (!id || missingClips.has(id)) return null;
  return `audio/${id}.mp3`;
}

/** 普通話例句音檔相對路徑；缺檔或 404 過就回 null。 */
export function mandarinClipUrl(text: string): string | null {
  const id = mandarinClipByText.get(text);
  if (!id || missingMandarinClips.has(id)) return null;
  return `audio-mandarin/${id}.mp3`;
}

/** 依朗讀語言取例句音檔路徑；無對應音檔則回 null（退回瀏覽器 TTS）。 */
export function clipUrlFor(text: string, lang: NarrationLang): string | null {
  return lang === 'cmn' ? mandarinClipUrl(text) : clipUrl(text);
}
