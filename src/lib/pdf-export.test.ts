import { describe, expect, it } from 'vitest';
import { chapters } from '../data';
import {
  answerDocument,
  answerText,
  courseDocument,
  displayedOrder,
  practiceQuestions,
  questionKey,
  quizQuestions,
  visibleText,
} from '../../scripts/pdf-course';

describe('pdf export content', () => {
  it('numbers every practice question once, from the section data', () => {
    const sections = chapters.flatMap((chapter) => chapter.sections);
    expect(sections).toHaveLength(88);
    const questions = practiceQuestions();
    expect(questions).toHaveLength(889);
    expect(questions.map((item) => item.number)).toEqual(questions.map((_, index) => index + 1));
    expect(new Set(questions.map((item) => item.question.id)).size).toBe(889);
    expect(questions.reduce((sum, item) => sum + (item.section ? 1 : 0), 0)).toBe(889);
  });

  it('prints lesson content and questions without answers', () => {
    const text = visibleText(courseDocument(''));
    expect(text).toContain('課程與練習題');
    expect(text).toContain('目錄');
    expect(text).toContain('播放步驟');
    expect(text).toContain('跟着讀一遍');
    expect(text).toContain('準備做小練習');
    expect(text).toContain('溫習清單');
    for (const chapter of chapters) {
      expect(text).toContain(chapter.title);
      for (const section of chapter.sections) expect(text).toContain(section.title);
    }
    for (const item of practiceQuestions()) expect(text).toContain(questionKey(item));
    expect(text).not.toContain('【參考答案】');
    const sample = practiceQuestions().find((item) => item.question.explanation.length > 12);
    expect(sample).toBeTruthy();
    expect(text).not.toContain(sample?.question.explanation ?? '');
  });

  it('prints the same numbers with the correct answer and explanation', () => {
    const text = visibleText(answerDocument(''));
    for (const item of practiceQuestions()) {
      expect(text).toContain(questionKey(item));
      expect(text).toContain(item.question.explanation);
      expect(text).toContain(answerText(item.question).slice(0, 12));
    }
    for (const item of quizQuestions()) expect(text).toContain(questionKey(item));
    expect(text.split('【參考答案】').length - 1).toBe(practiceQuestions().length + quizQuestions().length);
  });

  it('shows ordering items out of the correct sequence', () => {
    const item = practiceQuestions().find((entry) => entry.question.type === 'order');
    expect(item).toBeTruthy();
    const correct = (item?.question.order ?? []).join('\n');
    const shown = displayedOrder(item!.question).join('\n');
    expect(shown).not.toBe(correct);
    const course = courseDocument('');
    expect(course).toContain(displayedOrder(item!.question)[0]);
    expect(course).not.toContain(`請把下列各項排成正確次序（下面的次序不是答案）。</p><ol class="order"><li>${item?.question.order?.[0]}`);
  });
});
