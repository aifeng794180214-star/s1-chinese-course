import { describe, expect, it } from 'vitest';
import { gradeQuestion, normalizeAnswer, scoreQuestions } from './grade';
import type { Question } from '../types';

describe('normalizeAnswer', () => {
  it('ignores spaces and punctuation', () => {
    expect(normalizeAnswer('  地。 ')).toBe(normalizeAnswer('地'));
    expect(normalizeAnswer('教安！')).toBe('教安');
  });
});

describe('gradeQuestion', () => {
  const mc: Question = {
    id: 't-mc',
    type: 'mc',
    prompt: '選擇',
    options: ['甲', '乙', '丙'],
    answerIndex: 1,
    explanation: '乙才對。',
  };

  it('marks multiple choice', () => {
    expect(gradeQuestion(mc, { index: 1 }).correct).toBe(true);
    expect(gradeQuestion(mc, { index: 0 }).correct).toBe(false);
  });

  it('accepts equivalent fill answers', () => {
    const fill: Question = {
      id: 't-fill',
      type: 'fill',
      prompt: '填空',
      accept: ['地', '「地」'],
      explanation: '用地。',
    };
    expect(gradeQuestion(fill, { text: '地。' }).correct).toBe(true);
    expect(gradeQuestion(fill, { text: '的' }).correct).toBe(false);
  });

  it('checks order exactly', () => {
    const order: Question = {
      id: 't-order',
      type: 'order',
      prompt: '排序',
      order: ['稱呼', '正文', '日期'],
      explanation: '日期在最後。',
    };
    expect(gradeQuestion(order, { order: ['稱呼', '正文', '日期'] }).correct).toBe(true);
    expect(gradeQuestion(order, { order: ['日期', '稱呼', '正文'] }).correct).toBe(false);
  });

  it('scores a quiz', () => {
    const score = scoreQuestions([mc], { 't-mc': { index: 1 } });
    expect(score).toEqual({ correct: 1, total: 1 });
  });
});
