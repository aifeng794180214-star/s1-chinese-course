import { useEffect, useState } from 'react';
import { pickChineseVoice, voiceLabel } from '../lib/speech';

interface Props {
  text: string;
}

type Phase = 'idle' | 'playing' | 'paused';

export function ReadAloud({ text }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [note, setNote] = useState('用瀏覽器朗讀，優先粵語');

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setNote('這部瀏覽器不支援朗讀');
      return;
    }
    const update = () => {
      const voice = pickChineseVoice(synth.getVoices());
      setNote(voiceLabel(voice));
    };
    update();
    synth.addEventListener('voiceschanged', update);
    return () => {
      synth.removeEventListener('voiceschanged', update);
      synth.cancel();
    };
  }, []);

  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickChineseVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'zh-HK';
    utterance.rate = 0.92;
    utterance.onend = () => setPhase('idle');
    utterance.onerror = () => setPhase('idle');
    synth.speak(utterance);
    setPhase('playing');
  };

  const pause = () => {
    window.speechSynthesis?.pause();
    setPhase('paused');
  };

  const resume = () => {
    window.speechSynthesis?.resume();
    setPhase('playing');
  };

  const stop = () => {
    window.speechSynthesis?.cancel();
    setPhase('idle');
  };

  return (
    <div className="speech-bar" aria-label="朗讀控制">
      {phase !== 'playing' && phase !== 'paused' && (
        <button type="button" className="btn btn-primary" onClick={speak}>朗讀</button>
      )}
      {phase === 'playing' && (
        <button type="button" className="btn" onClick={pause}>暫停</button>
      )}
      {phase === 'paused' && (
        <button type="button" className="btn btn-primary" onClick={resume}>繼續</button>
      )}
      {phase !== 'idle' && (
        <button type="button" className="btn" onClick={stop}>停止</button>
      )}
      <span className="speech-note">{note}</span>
    </div>
  );
}
