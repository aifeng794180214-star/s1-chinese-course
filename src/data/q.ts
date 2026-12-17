import type { Question } from '../types';

export function mc(
  id: string,
  prompt: string,
  options: string[],
  answerIndex: number,
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'mc', prompt, options, answerIndex, explanation, ...extra };
}

export function identify(
  id: string,
  prompt: string,
  options: string[],
  answerIndex: number,
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'identify', prompt, options, answerIndex, explanation, ...extra };
}

export function fix(
  id: string,
  prompt: string,
  options: string[],
  answerIndex: number,
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'fix', prompt, options, answerIndex, explanation, ...extra };
}

export function fill(
  id: string,
  prompt: string,
  accept: string[],
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'fill', prompt, accept, explanation, ...extra };
}

export function tf(
  id: string,
  prompt: string,
  correct: boolean,
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'tf', prompt, options: ['對', '錯'], answerIndex: correct ? 0 : 1, explanation, ...extra };
}

export function orderQ(
  id: string,
  prompt: string,
  order: string[],
  explanation: string,
  extra?: Partial<Question>,
): Question {
  return { id, type: 'order', prompt, order, explanation, ...extra };
}
