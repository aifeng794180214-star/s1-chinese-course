import type { Chapter } from '../types';
import { chapter as ch01 } from './chapters/ch01';
import { chapter as ch02 } from './chapters/ch02';
import { chapter as ch03 } from './chapters/ch03';
import { chapter as ch04 } from './chapters/ch04';
import { chapter as ch05 } from './chapters/ch05';
import { chapter as ch06 } from './chapters/ch06';
import { chapter as ch07 } from './chapters/ch07';
import { chapter as ch08 } from './chapters/ch08';
import { chapter as ch09 } from './chapters/ch09';
import { chapter as ch10 } from './chapters/ch10';
import { extraBySection } from './extra';

const rawChapters: Chapter[] = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10];

export const chapters: Chapter[] = rawChapters.map((chapter) => ({
  ...chapter,
  sections: chapter.sections.map((section) => ({
    ...section,
    practice: [...section.practice, ...(extraBySection[section.id] ?? [])],
  })),
}));
