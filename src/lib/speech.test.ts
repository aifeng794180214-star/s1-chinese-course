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

describe('splitSentences', () => {
  it('keeps punctuation and merges very short pieces', () => {
    const parts = splitSentences('你好。這是第二句！第三句呢？');
    expect(parts.join('')).toContain('你好');
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((part) => part.length > 0)).toBe(true);
  });
});
