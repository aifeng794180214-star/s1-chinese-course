import type { Question } from '../types';

export interface GradeResponse {
  index?: number;
  text?: string;
  order?: string[];
}

export interface GradeResult {
  correct: boolean;
  expected: string;
}

export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .replace(/[\s\u3000]+/g, '')
    .replace(/[，,。．.！!？?：:；;、「」『』""''（）()]/g, '')
    .toLowerCase();
}

export function expectedLabel(question: Question): string {
  if (question.type === 'fill') {
    return question.accept?.[0] ?? '';
  }
  if (question.type === 'order') {
    return (question.order ?? []).join(' → ');
  }
  const index = question.answerIndex ?? 0;
  return question.options?.[index] ?? '';
}

export function gradeQuestion(question: Question, response: GradeResponse): GradeResult {
  const expected = expectedLabel(question);

  if (question.type === 'fill') {
    const given = normalizeAnswer(response.text ?? '');
    const correct = (question.accept ?? []).some((item) => normalizeAnswer(item) === given && given.length > 0);
    return { correct, expected };
  }

  if (question.type === 'order') {
    const wanted = question.order ?? [];
    const given = response.order ?? [];
    const correct = wanted.length > 0 && wanted.length === given.length && wanted.every((item, i) => item === given[i]);
    return { correct, expected };
  }

  const correct = response.index !== undefined && response.index === question.answerIndex;
  return { correct, expected };
}

export function scoreQuestions(
  questions: Question[],
  answers: Record<string, GradeResponse>,
): { correct: number; total: number } {
  let correct = 0;
  for (const question of questions) {
    if (gradeQuestion(question, answers[question.id] ?? {}).correct) correct += 1;
  }
  return { correct, total: questions.length };
}
