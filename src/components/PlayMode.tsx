import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Section } from '../types';
import { useSpeech } from '../speech-context';

interface Step {
  kicker: string;
  title: string;
  body: string;
  spoken: string;
}

function stepsFor(section: Section): Step[] {
  const steps: Step[] = [
    { kicker: '開始', title: section.title, body: '跟着讀一遍。每一頁都是這一節的一小步。', spoken: section.title },
  ];
  section.explanation.forEach((paragraph, index) => {
    steps.push({ kicker: '講解', title: `第 ${index + 1} 點`, body: paragraph, spoken: paragraph });
  });
  section.tips?.forEach((tip) => {
    steps.push({ kicker: '記住', title: '小提示', body: tip, spoken: tip });
  });
  section.examples.forEach((example, index) => {
    const body = `${example.text}\n${example.note}`;
    steps.push({ kicker: '例子', title: example.title || `例子 ${index + 1}`, body, spoken: `${example.text}。${example.note}` });
  });
  section.mistakes.forEach((mistake) => {
    steps.push({
      kicker: '常見錯誤',
      title: '不要這樣寫',
      body: `錯誤：${mistake.wrong}\n可以改成：${mistake.right}\n${mistake.why}`,
      spoken: `錯誤寫法先不要跟讀。可以改成：${mistake.right}。${mistake.why}`,
    });
  });
  steps.push({ kicker: '完成', title: '準備做小練習', body: '關掉播放模式，就可以做這一節的練習。', spoken: '準備做小練習。' });
  return steps;
}

export function PlayMode({ section, onClose }: { section: Section; onClose: () => void }) {
  const steps = useMemo(() => stepsFor(section), [section]);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const { speak, stop, pause, note } = useSpeech();
  const step = steps[index];
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  useEffect(() => {
    let timer = 0;
    let moved = false;
    const goNext = () => {
      if (moved || !auto) return;
      moved = true;
      setIndex((current) => (current + 1 < steps.length ? current + 1 : current));
    };
    if (auto) {
      speak(step.spoken, goNext);
      const wait = Math.min(14000, Math.max(2800, step.spoken.length * 95));
      timer = window.setTimeout(goNext, wait);
    }
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [index, auto, step.spoken, speak, stop, steps.length]);

  const jump = (next: number) => {
    setIndex(Math.min(steps.length - 1, Math.max(0, next)));
  };

  return createPortal(
    <div className="play-overlay" role="dialog" aria-label="播放模式">
      <div className={`play-stage ${reduceMotion ? 'still' : ''}`}>
        <div className="play-top">
          <span className="kicker">{step.kicker}</span>
          <button type="button" className="btn" onClick={onClose}>關閉</button>
        </div>
        <h2>{step.title}</h2>
        <p className="play-body">{step.body}</p>
        <div className="meter ink play-meter" aria-label="播放進度">
          <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
        <p className="speech-note">{index + 1} / {steps.length}　{note}</p>
        <div className="play-controls">
          <button type="button" className="btn" onClick={() => jump(index - 1)} disabled={index === 0}>上一步</button>
          {auto ? (
            <button type="button" className="btn btn-primary" onClick={() => { setAuto(false); pause(); }}>暫停</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setAuto(true)}>播放</button>
          )}
          <button type="button" className="btn" onClick={() => jump(index + 1)} disabled={index === steps.length - 1}>下一步</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
