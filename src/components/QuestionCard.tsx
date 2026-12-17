import { useMemo, useState } from 'react';
import type { Question } from '../types';
import { gradeQuestion } from '../lib/grade';
import { questionNarration } from '../lib/narration';
import { useSpeech } from '../speech-context';

interface Props {
  question: Question;
  index: number;
  onResult?: (correct: boolean) => void;
  large?: boolean;
}

function derange(items: string[], seed: string): string[] {
  if (items.length < 2) return [...items];
  const next = shuffle(items, seed);
  if (next.every((item, index) => item === items[index])) {
    return [...items.slice(1), items[0]];
  }
  return next;
}

function shuffle<T>(items: T[], seed: string): T[] {
  const copy = [...items];
  let hash = 0;
  for (const ch of seed) hash = (hash * 33 + ch.charCodeAt(0)) >>> 0;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuestionCard({ question, index, onResult, large = false }: Props) {
  const { speak } = useSpeech();
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState('');
  const initialOrder = useMemo(() => derange(question.order ?? [], question.id), [question.id, question.order]);
  const [order, setOrder] = useState<string[]>(initialOrder);
  const [checked, setChecked] = useState(false);

  const response = question.type === 'fill'
    ? { text }
    : question.type === 'order'
      ? { order }
      : { index: picked ?? undefined };

  const result = checked ? gradeQuestion(question, response) : null;

  const submit = (nextIndex?: number) => {
    const graded = gradeQuestion(question, question.type === 'fill'
      ? { text }
      : question.type === 'order'
        ? { order }
        : { index: nextIndex ?? picked ?? undefined });
    setChecked(true);
    onResult?.(graded.correct);
  };

  const retry = () => {
    setChecked(false);
    setPicked(null);
    setText('');
    setOrder(derange(question.order ?? [], `${question.id}-retry-${Date.now()}`));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setOrder(next);
    setChecked(false);
  };

  const typeLabel: Record<Question['type'], string> = {
    mc: '選擇題',
    fill: '填充題',
    identify: '辨識題',
    fix: '改錯題',
    order: '排序題',
    tf: '判斷題',
  };
  const options = question.type === 'tf' ? (question.options ?? ['對', '錯']) : question.options;

  return (
    <article className={large ? 'q-card q-card-large' : 'q-card'} data-testid={large ? 'quiz-card' : undefined}>
      <p className="kicker">{typeLabel[question.type]} {index + 1}</p>
      {question.passage && <div className="passage">{question.passage}</div>}
      <p><strong>{question.prompt}</strong></p>
      {large && (
        <button
          type="button"
          className="btn"
          data-testid="quiz-read"
          onClick={() => speak(result ? question.explanation : questionNarration(question))}
        >
          {result ? '朗讀解釋' : '朗讀題目'}
        </button>
      )}

      {(question.type === 'mc' || question.type === 'identify' || question.type === 'fix' || question.type === 'tf') && (
        <div className="choices" role="group" aria-label={question.prompt}>
          {options?.map((option, optionIndex) => {
            const show = checked && (optionIndex === question.answerIndex || optionIndex === picked);
            const cls = !show ? '' : optionIndex === question.answerIndex ? 'good' : 'bad';
            return (
              <button
                key={option}
                type="button"
                className={`choice ${cls}`}
                disabled={checked}
                onClick={() => {
                  setPicked(optionIndex);
                  submit(optionIndex);
                }}
              >
                {option}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'fill' && (
        <form
          className="fill-row"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <input
            aria-label="答案"
            value={text}
            disabled={checked}
            onChange={(event) => setText(event.target.value)}
            placeholder="輸入答案"
          />
          {!checked && <button className="btn btn-primary" type="submit">查看對錯</button>}
        </form>
      )}

      {question.type === 'order' && (
        <div>
          <p className="note">用「上移」「下移」排好次序，再查看對錯。</p>
          {order.map((item, itemIndex) => (
            <div className="order-item" key={`${item}-${itemIndex}`}>
              <span>{itemIndex + 1}. {item}</span>
              <span>
                <button type="button" className="icon-btn" disabled={checked} onClick={() => move(itemIndex, itemIndex - 1)}>上移</button>{' '}
                <button type="button" className="icon-btn" disabled={checked} onClick={() => move(itemIndex, itemIndex + 1)}>下移</button>
              </span>
            </div>
          ))}
          {!checked && <button type="button" className="btn btn-primary" onClick={() => submit()}>查看對錯</button>}
        </div>
      )}

      {result && (
        <div className={`feedback ${result.correct ? 'good burst-card' : 'bad shake'}`} role="status">
          {result.correct && <span className="burst" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>}
          <strong>{result.correct ? '答對了！' : '未答對。'}</strong>
          {!result.correct && <p>參考答案：{result.expected}</p>}
          <p>{question.explanation}</p>
          <button type="button" className="btn" onClick={retry}>再試一次</button>
        </div>
      )}
    </article>
  );
}
