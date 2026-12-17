import type { Question } from '../types';
import { chapters } from '../data';
import { lessonText } from './course';
import { stepsFor } from './playSteps';
import { splitSentences } from './speech';

export const PREVIEW_TEXT = '你好，我是你的中文朗讀。一起讀課文吧。';

export function questionNarration(question: Question): string {
  const parts: string[] = [];
  if (question.passage) parts.push(question.passage.trim());
  parts.push(question.prompt.trim());
  if (question.type !== 'order') {
    const options = question.type === 'tf' ? (question.options ?? ['對', '錯']) : (question.options ?? []);
    for (const option of options) parts.push(option.trim());
  }
  return parts.filter(Boolean).join('。');
}

function addSpoken(target: Set<string>, text: string) {
  for (const part of splitSentences(text)) {
    if (part) target.add(part);
  }
}

/** Every string the site passes to the sentence splitter, before dedupe. */
export function narrationSources(): string[] {
  const sources = [PREVIEW_TEXT];
  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      sources.push(lessonText(section));
      for (const step of stepsFor(section)) sources.push(step.spoken);
    }
    for (const question of chapter.quiz) {
      sources.push(questionNarration(question));
      sources.push(question.explanation);
    }
  }
  return sources;
}

/** Every sentence the website may read aloud, deduped by exact text. */
export function narratedTexts(): string[] {
  const texts = new Set<string>();
  for (const source of narrationSources()) addSpoken(texts, source);
  return [...texts];
}
