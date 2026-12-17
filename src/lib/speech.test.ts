import { describe, expect, it } from 'vitest';
import { voiceRank } from './speech';

describe('voiceRank', () => {
  it('prefers Hong Kong Cantonese, then Traditional Chinese, then other Chinese', () => {
    expect(voiceRank('zh-HK', 'Google 粵語')).toBeLessThan(voiceRank('zh-TW', '美佳'));
    expect(voiceRank('zh-TW', '美佳')).toBeLessThan(voiceRank('zh-CN', '普通话'));
    expect(voiceRank('en-US', 'Samantha')).toBe(9);
  });
});
