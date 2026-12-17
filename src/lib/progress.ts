import type { ProgressState } from '../types';

export const PROGRESS_KEY = 's1-chinese-course-progress-v1';

export const emptyProgress = (): ProgressState => ({
  completed: {},
  practice: {},
  quizzes: {},
  review: {},
});

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      completed: parsed.completed ?? {},
      practice: parsed.practice ?? {},
      quizzes: parsed.quizzes ?? {},
      review: parsed.review ?? {},
      lastSection: parsed.lastSection,
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
}
