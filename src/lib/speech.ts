export function voiceRank(lang: string, name: string): number {
  const text = `${lang} ${name}`.toLowerCase();
  if (text.includes('zh-hk') || text.includes('yue') || text.includes('cantonese') || text.includes('廣東') || text.includes('粤')) {
    return 0;
  }
  if (text.includes('zh-tw') || text.includes('zh-hant') || text.includes('cmn-hant')) return 1;
  if (text.startsWith('zh') || text.includes('chinese') || text.includes('中文')) return 2;
  return 9;
}

export function pickChineseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return [...voices]
    .filter((voice) => voiceRank(voice.lang, voice.name) < 9)
    .sort((a, b) => voiceRank(a.lang, a.name) - voiceRank(b.lang, b.name))[0];
}

export function voiceLabel(voice: SpeechSynthesisVoice | undefined): string {
  if (!voice) return '未找到中文語音，將嘗試以 zh-HK 朗讀';
  const rank = voiceRank(voice.lang, voice.name);
  if (rank === 0) return `粵語語音：${voice.name}`;
  if (rank === 1) return `繁體中文語音：${voice.name}`;
  return `中文語音：${voice.name}`;
}
