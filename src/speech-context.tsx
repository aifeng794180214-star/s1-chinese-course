import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  loadVoiceChoice,
  pickChineseVoice,
  saveVoiceChoice,
  sortVoices,
  splitSentences,
  voiceLabel,
} from './lib/speech';

type Phase = 'idle' | 'playing' | 'paused';

interface SpeechApi {
  voices: SpeechSynthesisVoice[];
  choice: string;
  choose: (voiceURI: string) => void;
  phase: Phase;
  note: string;
  speak: (text: string, onDone?: () => void) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

const SpeechContext = createContext<SpeechApi | null>(null);

export function SpeechProvider({ children }: { children: ReactNode }) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [choice, setChoice] = useState('auto');
  const [phase, setPhase] = useState<Phase>('idle');
  const [note, setNote] = useState('用瀏覽器朗讀，優先粵語');
  const generation = useRef(0);
  const partsRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);
  const doneRef = useRef<(() => void) | null>(null);

  const refresh = useCallback((nextChoice?: string) => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setNote('這部瀏覽器不支援朗讀');
      return;
    }
    const list = synth.getVoices();
    setVoices(list);
    const selected = nextChoice ?? loadVoiceChoice();
    setNote(voiceLabel(pickChineseVoice(list, selected)));
  }, []);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setNote('這部瀏覽器不支援朗讀');
      return;
    }
    const saved = loadVoiceChoice();
    setChoice(saved);
    refresh(saved);
    const onVoices = () => refresh(loadVoiceChoice());
    synth.addEventListener('voiceschanged', onVoices);
    const timer = window.setTimeout(onVoices, 250);
    return () => {
      synth.removeEventListener('voiceschanged', onVoices);
      window.clearTimeout(timer);
      generation.current += 1;
      synth.cancel();
    };
  }, [refresh]);

  const speakFrom = useCallback((index: number, gen: number) => {
    const synth = window.speechSynthesis;
    const part = partsRef.current[index];
    if (!synth || !part) {
      if (gen === generation.current) {
        setPhase('idle');
        const done = doneRef.current;
        doneRef.current = null;
        done?.();
      }
      return;
    }
    indexRef.current = index;
    const utterance = new SpeechSynthesisUtterance(part);
    const voice = pickChineseVoice(synth.getVoices(), loadVoiceChoice());
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'zh-HK';
    }
    utterance.rate = 0.92;
    utterance.pitch = 1;
    utterance.onend = () => {
      if (gen !== generation.current || pausedRef.current) return;
      speakFrom(index + 1, gen);
    };
    utterance.onerror = (event) => {
      if (gen !== generation.current) return;
      if (event.error === 'interrupted' || event.error === 'canceled') return;
      setPhase('idle');
    };
    window.setTimeout(() => {
      if (gen !== generation.current || pausedRef.current) return;
      synth.speak(utterance);
    }, 40);
    setPhase('playing');
  }, []);

  const speak = useCallback((text: string, onDone?: () => void) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    generation.current += 1;
    const gen = generation.current;
    pausedRef.current = false;
    doneRef.current = onDone ?? null;
    partsRef.current = splitSentences(text);
    synth.cancel();
    speakFrom(0, gen);
  }, [speakFrom]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    window.speechSynthesis?.pause();
    setPhase('paused');
  }, []);

  const resume = useCallback(() => {
    pausedRef.current = false;
    const synth = window.speechSynthesis;
    if (synth?.paused) {
      synth.resume();
      setPhase('playing');
      return;
    }
    speakFrom(indexRef.current, generation.current);
  }, [speakFrom]);

  const stop = useCallback(() => {
    generation.current += 1;
    pausedRef.current = false;
    doneRef.current = null;
    window.speechSynthesis?.cancel();
    setPhase('idle');
  }, []);

  const choose = useCallback((voiceURI: string) => {
    saveVoiceChoice(voiceURI);
    setChoice(voiceURI);
    refresh(voiceURI);
  }, [refresh]);

  const api = useMemo<SpeechApi>(() => ({
    voices: sortVoices(voices),
    choice,
    choose,
    phase,
    note,
    speak,
    pause,
    resume,
    stop,
  }), [voices, choice, choose, phase, note, speak, pause, resume, stop]);

  return <SpeechContext.Provider value={api}>{children}</SpeechContext.Provider>;
}

export function useSpeech(): SpeechApi {
  const value = useContext(SpeechContext);
  if (!value) throw new Error('SpeechProvider missing');
  return value;
}
