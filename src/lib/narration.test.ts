import { describe, expect, it } from 'vitest';
import manifest from '../../audio/manifest.json';
import { clipUrl, markClipMissing, registerClips } from './audioClips';
import { narrationSources, PREVIEW_TEXT, narratedTexts } from './narration';
import { splitSentences } from './speech';

const OPENERS = ['「', '『', '（', '“'] as const;
const CLOSERS = ['」', '』', '）', '”'] as const;
const LEADING = '。！？；，、：」』）”…';

function quotesBalanced(text: string): boolean {
  return OPENERS.every((opener, index) => {
    const closer = CLOSERS[index];
    return text.split(opener).length === text.split(closer).length;
  });
}

describe('narration manifest', () => {
  it('covers every sentence the site reads aloud', () => {
    const texts = narratedTexts();
    const byText = new Map(manifest.items.map((item) => [item.text, item]));
    const missing = texts.filter((text) => !byText.has(text));
    expect(missing).toEqual([]);
    expect(manifest.items).toHaveLength(texts.length);
    expect(manifest.voice).toBe('zh-HK-HiuGaaiNeural');
    expect(byText.has(PREVIEW_TEXT) || [...byText.keys()].some((text) => text.includes('你好，我是你的中文朗讀'))).toBe(true);
  });

  it('gives every utterance a stable id and a public mp3 path', () => {
    const ids = new Set<string>();
    const texts = new Set<string>();
    for (const item of manifest.items) {
      expect(item.id).toMatch(/^n[0-9a-f]{12}$/);
      expect(item.path).toBe(`public/audio/${item.id}.mp3`);
      expect(item.text.length).toBeGreaterThan(0);
      ids.add(item.id);
      texts.add(item.text);
    }
    expect(ids.size).toBe(manifest.items.length);
    expect(texts.size).toBe(manifest.items.length);
  });

  it('does not start an utterance with punctuation, and keeps quotes balanced when the source is', () => {
    const pieces = narratedTexts();
    const badStart = pieces.filter((text) => LEADING.includes(text[0]));
    expect(badStart).toEqual([]);
    for (const source of narrationSources()) {
      if (!quotesBalanced(source)) continue;
      for (const part of splitSentences(source)) {
        expect(LEADING.includes(part[0]), part).toBe(false);
        expect(quotesBalanced(part), part).toBe(true);
      }
    }
    const quoted = pieces.find((text) => text.includes('他買了三樣水果'));
    expect(quoted?.endsWith('」')).toBe(true);
  });

  it('resolves a clip url only for registered sentences', () => {
    const sample = manifest.items[0];
    registerClips([sample]);
    expect(clipUrl(sample.text)).toBe(`audio/${sample.id}.mp3`);
    expect(clipUrl('這句沒有錄音。')).toBeNull();
    markClipMissing(sample.text);
    expect(clipUrl(sample.text)).toBeNull();
  });
});
