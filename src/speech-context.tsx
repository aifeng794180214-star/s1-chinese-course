import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  NO_VOICE_HELP,
  loadVoiceChoice,
  pickSpeakingVoice,
  saveVoiceChoice,
  sortVoices,
  splitSentences,
  voiceLabel,
  fallbackTier,
} from './lib/speech';
import { PREVIEW_TEXT } from './lib/narration';
import { clipUrlFor, markClipMissing, markMandarinClipMissing, type NarrationLang } from './lib/audioClips';

type Phase = 'idle' | 'playing' | 'paused';

interface SpeechApi {
  voices: SpeechSynthesisVoice[];
  choice: string;
  choose: (voiceURI: string) => void;
  phase: Phase;
  note: string;
  message: string;
  canSpeak: boolean;
  engine: 'audio' | 'speech' | 'none';
  narrationLang: NarrationLang;
  setNarrationLang: (lang: NarrationLang) => void;
  speak: (text: string, onDone?: () => void, onFail?: () => void) => void;
  preload: (text: string) => void;
  hasClip: (text: string) => boolean;
  preview: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

const SpeechContext = createContext<SpeechApi | null>(null);
const PREVIEW = PREVIEW_TEXT;
const NARRATION_KEY = 's1-narration-lang';

function loadNarrationLang(): NarrationLang {
  try {
    return window.localStorage.getItem(NARRATION_KEY) === 'cmn' ? 'cmn' : 'yue';
  } catch {
    return 'yue';
  }
}

function saveNarrationLang(lang: NarrationLang): void {
  try {
    window.localStorage.setItem(NARRATION_KEY, lang);
  } catch {
    // localStorage 不可用時忽略。
  }
}

type ClipAudio = HTMLAudioElement & { abortPlayback?: () => void };

function waitForVoices(timeoutMs: number): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  if (!synth) return Promise.resolve([]);
  const current = synth.getVoices();
  if (current.length > 0) return Promise.resolve(current);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      synth.removeEventListener('voiceschanged', onChange);
      resolve(synth.getVoices());
    };
    const onChange = () => {
      if (synth.getVoices().length > 0) finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    synth.addEventListener('voiceschanged', onChange);
  });
}

export function SpeechProvider({ children }: { children: ReactNode }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [choice, setChoice] = useState('auto');
  const [phase, setPhase] = useState<Phase>('idle');
  const [note, setNote] = useState('正在尋找語音');
  const [message, setMessage] = useState('');
  const [engine, setEngine] = useState<'audio' | 'speech' | 'none'>('none');
  const [narrationLang, setNarrationLangState] = useState<NarrationLang>('yue');
  const generation = useRef(0);
  const partsRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);
  const doneRef = useRef<(() => void) | null>(null);
  const failRef = useRef<(() => void) | null>(null);
  const kept = useRef<SpeechSynthesisUtterance[]>([]);
  const choiceRef = useRef('auto');
  const audioRef = useRef<ClipAudio | null>(null);
  const narrationLangRef = useRef<NarrationLang>('yue');

  const stopAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const abort = audio.abortPlayback;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audioRef.current = null;
    abort?.();
  };

  const playClip = (url: string, gen: number) => new Promise<'ended' | 'error' | 'abort'>((resolve) => {
    const audio = new Audio(url) as ClipAudio;
    audio.preload = 'auto';
    audioRef.current = audio;
    let settled = false;
    const settle = (status: 'ended' | 'error' | 'abort') => {
      if (settled) return;
      settled = true;
      audio.abortPlayback = undefined;
      if (audioRef.current === audio) audioRef.current = null;
      resolve(status);
    };
    audio.abortPlayback = () => settle('abort');
    audio.onended = () => settle(gen === generation.current ? 'ended' : 'abort');
    audio.onerror = () => settle('error');
    audio.play().catch(() => settle('error'));
  });

  const describe = useCallback((list: SpeechSynthesisVoice[], selected: string) => {
    if (!window.speechSynthesis) {
      setMessage('這部瀏覽器不支援朗讀。請改用 Microsoft Edge 或 Chrome。');
      setNote('無法朗讀');
      return;
    }
    if (list.length === 0) {
      setMessage(NO_VOICE_HELP);
      setNote('沒有語音');
      return;
    }
    const voice = pickSpeakingVoice(list, selected);
    const chinese = voice ? fallbackTier(voice.lang, voice.name) < 5 : false;
    setNote(voiceLabel(voice));
    setMessage(chinese ? '' : NO_VOICE_HELP);
  }, []);

  const refresh = useCallback((nextChoice?: string) => {
    const synth = window.speechSynthesis;
    if (!synth) {
      describe([], 'auto');
      return;
    }
    const list = synth.getVoices();
    setVoices(list);
    const selected = nextChoice ?? choiceRef.current;
    describe(list, selected);
  }, [describe]);

  useEffect(() => {
    const saved = loadVoiceChoice();
    const savedLang = loadNarrationLang();
    narrationLangRef.current = savedLang;
    setNarrationLangState(savedLang);
    choiceRef.current = saved;
    setChoice(saved);
    const synth = window.speechSynthesis;
    if (!synth) {
      describe([], 'auto');
      return;
    }
    refresh(saved);
    const onVoices = () => refresh(choiceRef.current);
    synth.addEventListener('voiceschanged', onVoices);
    const waiter = waitForVoices(1600).then(() => refresh(choiceRef.current));
    return () => {
      synth.removeEventListener('voiceschanged', onVoices);
      void waiter;
      generation.current += 1;
      synth.cancel();
    };
  }, [describe, refresh]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      if (audioRef.current) return;
      const synth = window.speechSynthesis;
      if (!synth || pausedRef.current || !synth.speaking) return;
      synth.pause();
      synth.resume();
    }, 12000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const fail = useCallback((gen: number, text: string) => {
    if (gen !== generation.current) return;
    setPhase('idle');
    setMessage(text);
    const notify = failRef.current;
    failRef.current = null;
    doneRef.current = null;
    notify?.();
  }, []);

  const finish = useCallback((gen: number) => {
    if (gen !== generation.current) return;
    setPhase('idle');
    const notify = doneRef.current;
    doneRef.current = null;
    failRef.current = null;
    notify?.();
  }, []);

  const speakPart = useCallback((index: number, gen: number) => {
    const synth = window.speechSynthesis;
    const part = partsRef.current[index];
    if (!synth) {
      fail(gen, '這部瀏覽器不支援朗讀。請改用 Microsoft Edge 或 Chrome。');
      return;
    }
    if (!part) {
      finish(gen);
      return;
    }
    indexRef.current = index;
    const utterance = new SpeechSynthesisUtterance(part);
    kept.current.push(utterance);
    if (kept.current.length > 24) kept.current.splice(0, kept.current.length - 24);
    const voice = pickSpeakingVoice(synth.getVoices(), choiceRef.current);
    utterance.lang = voice?.lang || 'zh-HK';
    if (voice) {
      try {
        utterance.voice = voice;
      } catch {
        // Some browsers reject a voice object that is not a real SpeechSynthesisVoice.
      }
    }
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.onend = () => {
      if (gen !== generation.current || pausedRef.current) return;
      speakPart(index + 1, gen);
    };
    utterance.onerror = (event) => {
      if (gen !== generation.current) return;
      if (event.error === 'interrupted' || event.error === 'canceled') return;
      fail(gen, '朗讀沒有成功。請用 Microsoft Edge 打開這個檔案，並到 Windows「設定 > 時間與語言 > 語音」安裝粵語或中文語音。');
    };

    const start = () => {
      if (gen !== generation.current || pausedRef.current) return;
      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
        window.setTimeout(() => {
          if (gen === generation.current && !pausedRef.current && synth.paused) synth.resume();
        }, 80);
      } catch {
        fail(gen, '朗讀沒有成功。請用 Microsoft Edge 打開這個檔案，並到 Windows「設定 > 時間與語言 > 語音」安裝粵語或中文語音。');
      }
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      window.setTimeout(start, 60);
    } else {
      start();
    }
    setPhase('playing');
  }, [fail, finish]);

  const speak = useCallback((text: string, onDone?: () => void, onFail?: () => void) => {
    stopAudio();
    const synth = window.speechSynthesis;
    generation.current += 1;
    const gen = generation.current;
    pausedRef.current = false;
    doneRef.current = onDone ?? null;
    failRef.current = onFail ?? null;
    partsRef.current = splitSentences(text);
    const beginSpeech = (startAt: number) => {
      if (!synth) {
        fail(gen, '這部瀏覽器不支援朗讀。請改用 Microsoft Edge 或 Chrome。');
        return;
      }
      setEngine('speech');
      const voice = pickSpeakingVoice(synth.getVoices(), choiceRef.current);
      setNote(voiceLabel(voice));
      const ready = synth.getVoices();
      const start = (list: SpeechSynthesisVoice[]) => {
        if (gen !== generation.current) return;
        setVoices(list);
        if (list.length === 0) setMessage(NO_VOICE_HELP);
        speakPart(startAt, gen);
      };
      if (ready.length > 0) start(ready);
      else void waitForVoices(1200).then(start);
    };
    const run = async () => {
      for (let i = 0; i < partsRef.current.length; i += 1) {
        if (gen !== generation.current || pausedRef.current) return;
        const part = partsRef.current[i];
        const url = clipUrlFor(part, narrationLangRef.current);
        if (!url) {
          beginSpeech(i);
          return;
        }
        indexRef.current = i;
        setEngine('audio');
        setNote(narrationLangRef.current === 'cmn' ? '普通話錄音' : '粵語錄音');
        setPhase('playing');
        const result = await playClip(url, gen);
        if (gen !== generation.current) return;
        if (result === 'ended') continue;
        if (result === 'abort') return;
        narrationLangRef.current === 'cmn' ? markMandarinClipMissing(part) : markClipMissing(part);
        doneRef.current = null;
        failRef.current?.();
        beginSpeech(i);
        return;
      }
      finish(gen);
    };
    void run();
  }, [fail, finish, speakPart]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    if (audioRef.current && !audioRef.current.paused) audioRef.current.pause();
    else window.speechSynthesis?.pause();
    setPhase('paused');
  }, []);

  const resume = useCallback(() => {
    pausedRef.current = false;
    if (audioRef.current) {
      audioRef.current.play().catch(() => undefined);
      setPhase('playing');
      return;
    }
    const synth = window.speechSynthesis;
    if (synth?.paused) {
      synth.resume();
      setPhase('playing');
      return;
    }
    speakPart(indexRef.current, generation.current);
  }, [speakPart]);

  const stop = useCallback(() => {
    generation.current += 1;
    pausedRef.current = false;
    doneRef.current = null;
    failRef.current = null;
    stopAudio();
    window.speechSynthesis?.cancel();
    setEngine('none');
    setPhase('idle');
  }, []);

  const preload = useCallback((text: string) => {
    const part = splitSentences(text)[0];
    const url = part ? clipUrlFor(part, narrationLangRef.current) : null;
    if (!url) return;
    const audio = new Audio(url);
    audio.preload = 'auto';
  }, []);

  const hasClip = useCallback((text: string) => {
    const part = splitSentences(text)[0];
    return Boolean(part && clipUrlFor(part, narrationLangRef.current));
  }, []);

  const choose = useCallback((voiceURI: string) => {
    choiceRef.current = voiceURI;
    saveVoiceChoice(voiceURI);
    setChoice(voiceURI);
    refresh(voiceURI);
  }, [refresh]);

  const setNarrationLang = useCallback((lang: NarrationLang) => {
    narrationLangRef.current = lang;
    setNarrationLangState(lang);
    saveNarrationLang(lang);
  }, []);

  const preview = useCallback(() => {
    speak(PREVIEW);
  }, [speak]);

  const api = useMemo<SpeechApi>(() => ({
    voices: [...sortVoices(voices), ...voices.filter((voice) => fallbackTier(voice.lang, voice.name) === 5)],
    choice,
    choose,
    phase,
    note,
    message,
    canSpeak: typeof window !== 'undefined' && Boolean(window.speechSynthesis),
    engine,
    narrationLang,
    setNarrationLang,
    speak,
    preload,
    hasClip,
    preview,
    pause,
    resume,
    stop,
  }), [voices, choice, choose, phase, note, message, engine, narrationLang, setNarrationLang, speak, preload, hasClip, preview, pause, resume, stop]);

  return <SpeechContext.Provider value={api}>{children}</SpeechContext.Provider>;
}

export function useSpeech(): SpeechApi {
  const value = useContext(SpeechContext);
  if (!value) throw new Error('SpeechProvider missing');
  return value;
}
