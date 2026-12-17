import { describe, expect, it } from 'vitest';
import { fallbackTier, pickSpeakingVoice, splitSentences, voiceRank } from './speech';

describe('voiceRank', () => {
  it('prefers Microsoft natural Cantonese, then other natural Chinese, then Google, then the rest', () => {
    const hiuMaan = voiceRank('zh-HK', 'Microsoft HiuMaan Online (Natural)');
    const wanLung = voiceRank('zh-HK', 'Microsoft WanLung Online (Natural)');
    const twNatural = voiceRank('zh-TW', 'Microsoft HsiaoChen Online (Natural)');
    const cnNatural = voiceRank('zh-CN', 'Microsoft Xiaoxiao Online (Natural)');
    const googleHk = voiceRank('zh-HK', 'Google 粵語');
    const googleTw = voiceRank('zh-TW', 'Google 國語');
    const tw = voiceRank('zh-TW', '美佳');
    const cn = voiceRank('zh-CN', '普通话');
    expect(hiuMaan).toBe(wanLung);
    expect(hiuMaan).toBeLessThan(twNatural);
    expect(twNatural).toBeLessThan(cnNatural);
    expect(cnNatural).toBeLessThan(googleHk);
    expect(googleHk).toBeLessThan(googleTw);
    expect(googleTw).toBeLessThan(tw);
    expect(tw).toBeLessThan(cn);
    expect(voiceRank('en-US', 'Samantha')).toBeGreaterThan(cn);
  });
});

describe('pickSpeakingVoice', () => {
  const voices = [
    { lang: 'en-US', name: 'Samantha', voiceURI: 'en' },
    { lang: 'zh-CN', name: 'Xiaoxiao', voiceURI: 'cn' },
    { lang: 'yue-HK', name: 'Yue', voiceURI: 'yue' },
    { lang: 'zh-HK', name: 'Microsoft HiuMaan Online (Natural)', voiceURI: 'hk' },
    { lang: 'zh-TW', name: 'HsiaoChen', voiceURI: 'tw' },
  ];

  it('falls back from Cantonese to any voice', () => {
    expect(pickSpeakingVoice(voices)?.voiceURI).toBe('hk');
    expect(pickSpeakingVoice(voices.filter((voice) => voice.voiceURI !== 'hk'))?.voiceURI).toBe('yue');
    expect(pickSpeakingVoice(voices.filter((voice) => !['hk', 'yue'].includes(voice.voiceURI!)))?.voiceURI).toBe('tw');
    expect(pickSpeakingVoice([{ lang: 'en-GB', name: 'Libby', voiceURI: 'en2' }])?.voiceURI).toBe('en2');
    expect(fallbackTier('zh-CN', 'Xiaoxiao')).toBeLessThan(fallbackTier('en-US', 'Samantha'));
  });
});

const LEADING = '。！？；，、：」』）”…';

describe('splitSentences', () => {
  it('keeps punctuation and merges very short pieces', () => {
    const parts = splitSentences('你好。這是第二句！第三句呢？');
    expect(parts.join('')).toContain('你好');
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((part) => part.length > 0)).toBe(true);
  });

  it('keeps a closing quote with the sentence that ends before it', () => {
    const parts = splitSentences('冒號用來提起下文，例如「他買了三樣水果：蘋果、橙和梨。」直接引用別人的話。');
    expect(parts[0]).toBe('冒號用來提起下文，例如「他買了三樣水果：蘋果、橙和梨。」');
    expect(parts[1]).toBe('直接引用別人的話。');
    expect(parts.every((part) => !LEADING.includes(part[0]))).toBe(true);
  });

  it('treats ！？； the same way and never starts a piece with punctuation', () => {
    expect(splitSentences('「這真是太好了！」他說。')).toEqual(['「這真是太好了！」', '他說。']);
    expect(splitSentences('（這樣說可以嗎？）下一句。')).toEqual(['（這樣說可以嗎？）', '下一句。']);
    const marked = splitSentences('請特別注意這一點；『還有一句。』然後完成。');
    expect(marked[0]).toBe('請特別注意這一點；');
    expect(marked.some((part) => part.includes('『還有一句。』'))).toBe(true);
    expect(marked.every((part) => !LEADING.includes(part[0]))).toBe(true);
    const doubled = splitSentences('解釋用現代漢語，盡量寫成短語或一句話。。位置不同，作用不同。');
    expect(doubled.map((part) => part[0])).not.toContain('。');
    expect(doubled.some((part) => part.startsWith('位置不同，作用不同。'))).toBe(true);
  });
});
