export const VOICE_KEY = 's1-chinese-course-voice-v1';

export interface VoicePick {
  lang: string;
  name: string;
  voiceURI?: string;
}

const NAMED_HK = /hiugaai|hiu[\s-]*gaai|曉佳|hiumaan|hiu[\s-]*maan|曉曼|wanlung|wan[\s-]*lung|雲龍/;

export function isChineseVoice(lang: string, name: string): boolean {
  return languageGroup(lang, name) < 3;
}

function languageGroup(lang: string, name: string): number {
  const text = `${lang} ${name}`.toLowerCase();
  if (text.includes('zh-hk') || text.includes('yue') || text.includes('cantonese') || text.includes('廣東') || text.includes('粤') || NAMED_HK.test(text)) {
    return 0;
  }
  if (text.includes('zh-tw') || text.includes('zh-hant') || text.includes('cmn-hant')) return 1;
  if (text.startsWith('zh') || text.includes('chinese') || text.includes('中文')) return 2;
  return 3;
}

function isNatural(name: string): boolean {
  const text = name.toLowerCase();
  return text.includes('natural') || text.includes('neural') || text.includes('自然');
}

function isMicrosoft(name: string): boolean {
  const text = name.toLowerCase();
  return text.includes('microsoft') || NAMED_HK.test(text);
}

function isGoogle(name: string): boolean {
  return name.toLowerCase().includes('google');
}

/** Lower is better. 100 means the voice is not Chinese. */
export function voiceRank(lang: string, name: string): number {
  const group = languageGroup(lang, name);
  if (group === 3) return 100;
  const text = `${lang} ${name}`.toLowerCase();
  if (isNatural(name) && isMicrosoft(name) && group === 0 && NAMED_HK.test(text)) return 0;
  if (isNatural(name) && isMicrosoft(name) && group === 0) return 1;
  if (isNatural(name) && isMicrosoft(name) && group === 1) return 2;
  if (isNatural(name) && isMicrosoft(name) && group === 2) return 3;
  if (isGoogle(name) && group === 0) return 4;
  if (isGoogle(name) && group === 1) return 5;
  if (isGoogle(name) && group === 2) return 6;
  return 7 + group;
}

export function sortVoices<T extends VoicePick>(voices: T[]): T[] {
  return [...voices]
    .filter((voice) => voiceRank(voice.lang, voice.name) < 100)
    .sort((a, b) => voiceRank(a.lang, a.name) - voiceRank(b.lang, b.name) || a.name.localeCompare(b.name));
}

/** zh-HK, then yue, zh-TW, zh-CN, any Chinese, then any voice at all. */
export function fallbackTier(lang: string, name: string): number {
  const text = `${lang} ${name}`.toLowerCase();
  if (text.includes('zh-hk')) return 0;
  if (text.includes('yue') || text.includes('cantonese') || text.includes('廣東') || text.includes('粤')) return 1;
  if (text.includes('zh-tw') || text.includes('zh-hant') || text.includes('cmn-hant')) return 2;
  if (text.includes('zh-cn') || text.includes('zh-hans') || text.includes('cmn-hans')) return 3;
  if (text.startsWith('zh') || text.includes('chinese') || text.includes('中文')) return 4;
  return 5;
}

export function pickSpeakingVoice<T extends VoicePick>(voices: T[], choice = 'auto'): T | undefined {
  if (choice && choice !== 'auto') {
    const chosen = voices.find((voice) => voice.voiceURI === choice || voice.name === choice);
    if (chosen) return chosen;
  }
  return [...voices].sort((a, b) => {
    const tier = fallbackTier(a.lang, a.name) - fallbackTier(b.lang, b.name);
    if (tier !== 0) return tier;
    return voiceRank(a.lang, a.name) - voiceRank(b.lang, b.name) || a.name.localeCompare(b.name);
  })[0];
}

export function pickChineseVoice<T extends VoicePick>(voices: T[], choice = 'auto'): T | undefined {
  const ranked = sortVoices(voices);
  if (choice && choice !== 'auto') {
    const chosen = ranked.find((voice) => voice.voiceURI === choice || voice.name === choice);
    if (chosen) return chosen;
  }
  return ranked[0];
}

export const NO_VOICE_HELP = '這部電腦沒有可用的中文語音。請打開 Windows「設定 > 時間與語言 > 語音」，加入粵語或中文語音，然後用 Microsoft Edge 打開這個檔案。Edge 的 Natural 語音最自然。';

export function voiceLabel(voice: VoicePick | undefined): string {
  if (!voice) return '未找到中文語音，將嘗試以 zh-HK 朗讀';
  const rank = voiceRank(voice.lang, voice.name);
  if (rank <= 1) return `粵語語音：${voice.name}`;
  if (rank === 2 || rank === 5 || rank === 8) return `繁體中文語音：${voice.name}`;
  return `中文語音：${voice.name}`;
}

const SENTENCE_END = new Set(['。', '！', '？', '；', '\n']);
const OPEN_TO_CLOSE: Record<string, string> = { '「': '」', '『': '』', '（': '）', '“': '”' };
const CLOSE_TO_OPEN: Record<string, string> = { '」': '「', '』': '『', '）': '（', '”': '“' };
/** Punctuation that must not begin an utterance. Opening quotes are allowed. */
const LEADING_PUNCT = new Set(['。', '！', '？', '；', '，', '、', '：', '」', '』', '）', '”', '…']);

function isCloser(char: string): boolean {
  return Object.prototype.hasOwnProperty.call(CLOSE_TO_OPEN, char);
}

function endsWithSentenceEnd(text: string): boolean {
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const char = text[i];
    if (isCloser(char) || char.trim() === '') continue;
    return SENTENCE_END.has(char);
  }
  return false;
}

function enderBeforeCloser(source: string, closerIndex: number): boolean {
  let index = closerIndex - 1;
  while (index >= 0 && isCloser(source[index])) index -= 1;
  return index >= 0 && SENTENCE_END.has(source[index]);
}

/** Split into sentences. Closing quotes stay with the sentence they close, and a piece never starts with punctuation. */
export function splitSentences(text: string): string[] {
  const source = text.replace(/\r\n/g, '\n').trim();
  if (!source) return [];
  const raw: string[] = [];
  const stack: string[] = [];
  let start = 0;
  const emit = (end: number) => {
    const piece = source.slice(start, end).trim();
    if (piece) raw.push(piece);
    start = end;
  };
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (OPEN_TO_CLOSE[char]) {
      stack.push(char);
      continue;
    }
    if (isCloser(char) && stack[stack.length - 1] === CLOSE_TO_OPEN[char]) {
      stack.pop();
      if (stack.length === 0 && enderBeforeCloser(source, i)) {
        let end = i + 1;
        while (end < source.length && isCloser(source[end])) end += 1;
        emit(end);
        i = end - 1;
      }
      continue;
    }
    if (stack.length === 0 && SENTENCE_END.has(char)) {
      let end = i + 1;
      while (end < source.length && isCloser(source[end])) end += 1;
      emit(end);
      i = end - 1;
    }
  }
  emit(source.length);

  const merged: string[] = [];
  for (let piece of raw) {
    const previous = merged[merged.length - 1];
    if (previous && previous.length < 8) {
      piece = `${previous}${piece}`;
      merged.pop();
    }
    while (piece && LEADING_PUNCT.has(piece[0])) {
      const punct = piece[0];
      const rest = piece.slice(1).trimStart();
      if (merged.length === 0) {
        piece = rest;
        continue;
      }
      const target = merged[merged.length - 1];
      if (!(SENTENCE_END.has(punct) && endsWithSentenceEnd(target))) {
        merged[merged.length - 1] = `${target}${punct}`;
      }
      piece = rest;
    }
    if (piece) merged.push(piece);
  }
  return merged.length > 0 ? merged : [source];
}

export function loadVoiceChoice(): string {
  try {
    return localStorage.getItem(VOICE_KEY) || 'auto';
  } catch {
    return 'auto';
  }
}

export function saveVoiceChoice(choice: string): void {
  localStorage.setItem(VOICE_KEY, choice);
}
