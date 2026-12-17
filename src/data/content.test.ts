import { describe, expect, it } from 'vitest';
import { chapters } from './index';
import { reviewGroups } from './review';
import { SIMPLIFIED_CHARS } from '../lib/simplifiedChars';
import type { Question } from '../types';

const simplified = new Set(SIMPLIFIED_CHARS);

const expectedTitles: Record<string, string[]> = {
  語文基礎知識: ['字音與字形', '詞語與成語', '標點符號', '詞類', '句子成分', '句式', '病句類型與修改'],
  修辭手法: ['修辭手法總覽', '比喻', '擬人', '誇張', '排比', '對偶', '反問', '設問', '借代', '反覆', '對比', '襯托', '其他中一常見的修辭手法', '分析修辭作用的答題方法'],
  記敘文: ['記敘文的六要素', '記敘的順序', '記敘文的結構', '詳寫和略寫', '怎樣把事情寫具體', '記敘文的寫作步驟', '記敘文範文與批註', '記敘文常用的寫法', '記敘文常見錯誤'],
  描寫文: ['人物描寫', '景物描寫', '場面描寫', '描寫文常見錯誤'],
  抒情文: ['直接抒情', '間接抒情', '直接抒情與間接抒情比較', '抒情文的寫作要點', '怎樣寫抒情文', '抒情文範文與批註', '抒情文常見錯誤', '抒情的常用語句'],
  說明文: ['說明對象與特徵', '說明的順序', '說明方法', '說明語言', '怎樣寫說明文', '說明文範文與批註', '說明文和記敘文、描寫文的分別', '說明文常見錯誤'],
  古詩與文言文: ['怎樣讀文言文', '常見文言虛詞', '怎樣翻譯文言文', '古詩的基本知識', '怎樣賞析古詩', '怎樣回答古詩和文言文題目', '文言文學習建議'],
  實用文: ['實用文總覽', '書信', '便條', '日記', '週記', '通告', '啟事', '邀請卡和賀卡', '演講辭', '實用文格式比較'],
  寫作: ['一般寫作過程', '怎樣寫記敘文作文', '怎樣寫描寫文作文', '怎樣寫抒情文作文', '怎樣寫說明文作文', '審題錯誤', '作文評分準則', '寫作常用詞語庫', '作文修改清單'],
  綜合閱讀: ['閱讀文章的步驟', '常見閱讀題型', '內容理解題', '詞語解釋題', '修辭辨識與作用題', '主旨題', '寫作手法題', '人物性格分析題', '段落作用題', '個人感受題', '閱讀答題注意事項', '閱讀範文與題目示範'],
};

function simplifiedHits(value: unknown, key: string, exempt: boolean, path: string, hits: string[]) {
  if (typeof value === 'string') {
    if (exempt || key === 'wrong') return;
    for (const ch of value) {
      if (simplified.has(ch)) hits.push(`${path}：${ch}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => simplifiedHits(item, key, exempt, `${path}[${index}]`, hits));
    return;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const nextExempt = exempt || record.marksWrongExample === true;
    for (const [childKey, child] of Object.entries(record)) {
      if (childKey === 'marksWrongExample') continue;
      simplifiedHits(child, childKey, nextExempt, `${path}.${childKey}`, hits);
    }
  }
}

function assertQuestion(question: Question) {
  expect(question.explanation.length).toBeGreaterThan(0);
  if (question.type === 'fill') {
    expect(question.accept?.length).toBeGreaterThan(0);
  } else if (question.type === 'order') {
    expect((question.order?.length ?? 0)).toBeGreaterThan(1);
  } else {
    expect(question.options?.length).toBeGreaterThan(1);
    expect(question.answerIndex).toBeGreaterThanOrEqual(0);
    expect(question.answerIndex).toBeLessThan(question.options?.length ?? 0);
  }
}

describe('course content', () => {
  it('has ten chapters, the review list, and every expected section', () => {
    expect(chapters).toHaveLength(10);
    expect(reviewGroups.length).toBeGreaterThan(0);
    expect(reviewGroups.some((group) => group.kind === 'memorize')).toBe(true);
    expect(reviewGroups.some((group) => group.kind === 'practice')).toBe(true);
    for (const chapter of chapters) {
      expect(expectedTitles[chapter.title]).toEqual(chapter.sections.map((section) => section.title));
    }
  });

  it('gives every section an explanation, examples, mistakes and at least ten questions', () => {
    const ids = new Set<string>();
    const prompts = new Set<string>();
    let questions = 0;
    let minPractice = Number.POSITIVE_INFINITY;
    for (const chapter of chapters) {
      expect(chapter.quiz.length).toBeGreaterThanOrEqual(5);
      for (const question of chapter.quiz) {
        expect(ids.has(question.id)).toBe(false);
        ids.add(question.id);
        assertQuestion(question);
        questions += 1;
      }
      for (const section of chapter.sections) {
        expect(section.explanation.length).toBeGreaterThanOrEqual(3);
        expect(section.examples.length).toBeGreaterThanOrEqual(2);
        expect(section.mistakes.length).toBeGreaterThanOrEqual(2);
        expect(section.practice.length).toBeGreaterThanOrEqual(10);
        minPractice = Math.min(minPractice, section.practice.length);
        const seenHere = new Set<string>();
        for (const question of section.practice) {
          expect(ids.has(question.id)).toBe(false);
          expect(seenHere.has(question.prompt)).toBe(false);
          seenHere.add(question.prompt);
          prompts.add(question.prompt);
          ids.add(question.id);
          assertQuestion(question);
          questions += 1;
        }
      }
    }
    expect(minPractice).toBeGreaterThanOrEqual(10);
    expect(questions).toBeGreaterThanOrEqual(880);
    expect(prompts.size).toBeGreaterThan(800);
  });

  it('shows a visual format for each practical-writing type that has a layout', () => {
    const practical = chapters.find((chapter) => chapter.title === '實用文');
    expect(practical).toBeTruthy();
    for (const title of ['書信', '便條', '日記', '週記', '通告', '啟事', '邀請卡和賀卡', '演講辭']) {
      const section = practical?.sections.find((item) => item.title === title);
      expect(section?.formats?.length).toBeGreaterThan(0);
      expect(section?.formats?.[0].blocks.length).toBeGreaterThan(2);
    }
  });

  it('does not use simplified characters except inside clearly marked wrong examples', () => {
    const hits: string[] = [];
    simplifiedHits({ chapters, reviewGroups }, 'root', false, 'content', hits);
    expect(hits).toEqual([]);
    const blob = JSON.stringify({ chapters, reviewGroups });
    for (const word of ['准备', '标准', '准确', '后面', '以后', '云朵', '什么', '里面', '学习', '这个']) {
      expect(blob.includes(word)).toBe(false);
    }
  });
});
