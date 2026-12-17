import type { Chapter, Section } from '../types';
import { chapters } from '../data';

export function allSections(): { chapter: Chapter; section: Section }[] {
  return chapters.flatMap((chapter) => chapter.sections.map((section) => ({ chapter, section })));
}

export function findChapter(chapterId: string): Chapter | undefined {
  return chapters.find((chapter) => chapter.id === chapterId);
}

export function findSection(chapterId: string, sectionId: string): { chapter: Chapter; section: Section } | undefined {
  const chapter = findChapter(chapterId);
  const section = chapter?.sections.find((item) => item.id === sectionId);
  if (!chapter || !section) return undefined;
  return { chapter, section };
}

export function sectionNeighbors(chapterId: string, sectionId: string): {
  prev?: { chapterId: string; sectionId: string; title: string };
  next?: { chapterId: string; sectionId: string; title: string };
} {
  const list = allSections();
  const index = list.findIndex((item) => item.chapter.id === chapterId && item.section.id === sectionId);
  const prev = index > 0 ? list[index - 1] : undefined;
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : undefined;
  return {
    prev: prev ? { chapterId: prev.chapter.id, sectionId: prev.section.id, title: prev.section.title } : undefined,
    next: next ? { chapterId: next.chapter.id, sectionId: next.section.id, title: next.section.title } : undefined,
  };
}

export function lessonText(section: Section): string {
  const parts: string[] = [section.title, ...section.explanation];
  if (section.tips?.length) parts.push('小提示', ...section.tips);
  parts.push('例子');
  for (const example of section.examples) {
    if (example.title) parts.push(example.title);
    parts.push(example.text, '批註', example.note);
  }
  parts.push('常見錯誤');
  for (const mistake of section.mistakes) {
    parts.push(`錯誤寫法：${mistake.wrong}`, `可以改成：${mistake.right}`, mistake.why);
  }
  return parts.join('。');
}
