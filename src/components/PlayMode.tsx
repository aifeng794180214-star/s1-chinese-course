import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Section } from '../types';
import { stepsFor } from '../lib/playSteps';
import { useSpeech } from '../speech-context';

function stepDuration(text: string, canSpeak: boolean): number {
  const base = Math.min(9000, Math.max(1600, text.length * 55));
  return canSpeak ? base + 500 : base;
}

export function PlayLauncher({ section }: { section: Section }) {
  const steps = useMemo(() => stepsFor(section), [section]);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { speak, stop, canSpeak, note, message, preload, hasClip, engine } = useSpeech();
  const speakRef = useRef(speak);
  const stopRef = useRef(stop);
  speakRef.current = speak;
  stopRef.current = stop;
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const step = steps[index];
  const spoken = step?.spoken ?? '';
  const tokenRef = useRef(0);
  const handedOff = useRef(false);
  const timerRef = useRef(0);

  const openPlay = () => {
    window.speechSynthesis?.resume();
    tokenRef.current += 1;
    const token = tokenRef.current;
    handedOff.current = true;
    setIndex(0);
    setPlaying(true);
    setOpen(true);
    const first = steps[0].spoken;
    const clip = hasClip(first);
    const go = () => {
      if (tokenRef.current !== token) return;
      tokenRef.current += 1;
      window.clearTimeout(timerRef.current);
      setIndex((current) => (current + 1 < steps.length ? current + 1 : current));
    };
    const arm = (ms: number) => {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(go, ms);
    };
    arm(clip ? 180000 : stepDuration(first, canSpeak));
    speak(first, clip ? go : undefined, () => arm(stepDuration(first, false)));
  };

  useEffect(() => {
    if (!open || !playing || !spoken) return undefined;
    const token = tokenRef.current;
    let moved = false;
    const advance = () => {
      if (moved || tokenRef.current !== token) return;
      moved = true;
      tokenRef.current += 1;
      window.clearTimeout(timerRef.current);
      setIndex((current) => (current + 1 < steps.length ? current + 1 : current));
    };
    const arm = (ms: number) => {
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(advance, ms);
    };
    const next = steps[index + 1];
    if (next) preload(next.spoken);
    const alreadyStarted = handedOff.current;
    handedOff.current = false;
    if (!alreadyStarted) {
      const clip = hasClip(spoken);
      arm(clip ? 180000 : stepDuration(spoken, canSpeak));
      try {
        speakRef.current(spoken, clip ? advance : undefined, () => arm(stepDuration(spoken, false)));
      } catch {
        arm(stepDuration(spoken, false));
      }
    }
    return () => {
      moved = true;
      window.clearTimeout(timerRef.current);
    };
  }, [open, playing, index, spoken, canSpeak, steps.length, preload, hasClip]);

  useEffect(() => {
    if (open && !playing) stopRef.current();
  }, [open, playing]);

  const jump = (next: number) => {
    tokenRef.current += 1;
    stop();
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
            <p className="speech-note" data-testid="narration-mode" data-engine={engine}>{index + 1} / {steps.length}　{note}</p>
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
