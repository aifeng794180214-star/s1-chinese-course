import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Section } from '../types';
import { useSpeech } from '../speech-context';

interface Step {
  kicker: string;
  title: string;
  body: string;
  spoken: string;
}

export function stepsFor(section: Section): Step[] {
  const steps: Step[] = [
    { kicker: '開始', title: section.title, body: '跟着讀一遍。每一頁都是這一節的一小步。', spoken: `${section.title}。跟着讀一遍。` },
  ];
  section.explanation.forEach((paragraph, index) => {
    steps.push({ kicker: '講解', title: `第 ${index + 1} 點`, body: paragraph, spoken: paragraph });
  });
  section.tips?.forEach((tip) => {
    steps.push({ kicker: '記住', title: '小提示', body: tip, spoken: tip });
  });
  section.examples.forEach((example, index) => {
    steps.push({
      kicker: '例子',
      title: example.title || `例子 ${index + 1}`,
      body: `${example.text}\n${example.note}`,
      spoken: `${example.text}。${example.note}`,
    });
  });
  section.mistakes.forEach((mistake) => {
    steps.push({
      kicker: '常見錯誤',
      title: '不要這樣寫',
      body: `錯誤：${mistake.wrong}\n可以改成：${mistake.right}\n${mistake.why}`,
      spoken: `可以改成：${mistake.right}。${mistake.why}`,
    });
  });
  steps.push({ kicker: '完成', title: '準備做小練習', body: '關掉播放模式，就可以做這一節的練習。', spoken: '準備做小練習。' });
  return steps;
}

function stepDuration(text: string, canSpeak: boolean): number {
  const base = Math.min(9000, Math.max(1600, text.length * 55));
  return canSpeak ? base + 500 : base;
}

export function PlayLauncher({ section }: { section: Section }) {
  const steps = useMemo(() => stepsFor(section), [section]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { speak, stop, canSpeak, note, message } = useSpeech();
  const speakRef = useRef(speak);
  const stopRef = useRef(stop);
  speakRef.current = speak;
  stopRef.current = stop;
  const skipSpeak = useRef(false);
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const step = steps[index];
  const spoken = step?.spoken ?? '';

  const openPlay = () => {
    setIndex(0);
    setPlaying(true);
    setOpen(true);
    skipSpeak.current = true;
    speak(steps[0].spoken);
  };

  useEffect(() => {
    if (!open || !playing || !spoken) return undefined;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1 < steps.length ? current + 1 : current));
    }, stepDuration(spoken, canSpeak));
    try {
      if (skipSpeak.current) skipSpeak.current = false;
      else speakRef.current(spoken);
    } catch {
      // Timed advance still runs when speech throws.
    }
    return () => window.clearTimeout(timer);
  }, [open, playing, index, spoken, canSpeak, steps.length]);

  useEffect(() => {
    if (open && !playing) stopRef.current();
  }, [open, playing]);

  const jump = (next: number) => {
    setIndex(Math.min(steps.length - 1, Math.max(0, next)));
    setPlaying(true);
  };

  return (
    <>
      <button type="button" className="btn btn-primary" data-testid="play-open" onClick={openPlay}>播放模式</button>
      {open && createPortal(
        <div className="play-overlay" role="dialog" aria-label="播放模式" data-testid="play-mode">
          <div className={`play-stage ${reduceMotion ? 'still' : ''}`}>
            <div className="play-top">
              <span className="kicker">{step.kicker}</span>
              <button type="button" className="btn" onClick={() => { setOpen(false); setPlaying(false); stop(); }}>關閉</button>
            </div>
            <h2 data-testid="play-title">{step.title}</h2>
            <p className="play-body">{step.body}</p>
            {message && <p className="speech-help" data-testid="speech-message">{message}</p>}
            <div className="meter play-meter" aria-label="播放進度">
              <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
            </div>
            <p className="speech-note">{index + 1} / {steps.length}　{note}</p>
            <div className="play-controls">
              <button type="button" className="btn" data-testid="play-prev" onClick={() => jump(index - 1)} disabled={index === 0}>上一步</button>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="play-toggle"
                onClick={() => setPlaying((value) => !value)}
              >
                {playing ? '暫停' : '播放'}
              </button>
              <button type="button" className="btn" data-testid="play-next" onClick={() => jump(index + 1)} disabled={index === steps.length - 1}>下一步</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
