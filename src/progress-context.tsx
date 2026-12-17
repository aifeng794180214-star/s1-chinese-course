import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ProgressState } from './types';
import { emptyProgress, loadProgress, saveProgress } from './lib/progress';

interface ProgressApi {
  state: ProgressState;
  markSection: (chapterId: string, sectionId: string) => void;
  visitSection: (chapterId: string, sectionId: string) => void;
  recordPractice: (questionId: string, correct: boolean) => void;
  recordQuiz: (chapterId: string, correct: number, total: number) => void;
  toggleReview: (id: string) => void;
  reset: () => void;
}

const ProgressContext = createContext<ProgressApi | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState | null>(null);

  useEffect(() => {
    setState(loadProgress());
  }, []);

  useEffect(() => {
    if (state) saveProgress(state);
  }, [state]);

  const markSection = useCallback((chapterId: string, sectionId: string) => {
    const key = `${chapterId}/${sectionId}`;
    setState((prev) => {
      const base = prev ?? emptyProgress();
      return { ...base, completed: { ...base.completed, [key]: true } };
    });
  }, []);

  const visitSection = useCallback((chapterId: string, sectionId: string) => {
    setState((prev) => {
      const base = prev ?? emptyProgress();
      if (base.lastSection?.chapterId === chapterId && base.lastSection.sectionId === sectionId) return base;
      return { ...base, lastSection: { chapterId, sectionId } };
    });
  }, []);

  const recordPractice = useCallback((questionId: string, correct: boolean) => {
    setState((prev) => {
      const base = prev ?? emptyProgress();
      return { ...base, practice: { ...base.practice, [questionId]: { correct, at: Date.now() } } };
    });
  }, []);

  const recordQuiz = useCallback((chapterId: string, correct: number, total: number) => {
    setState((prev) => {
      const base = prev ?? emptyProgress();
      return { ...base, quizzes: { ...base.quizzes, [chapterId]: { correct, total, at: Date.now() } } };
    });
  }, []);

  const toggleReview = useCallback((id: string) => {
    setState((prev) => {
      const base = prev ?? emptyProgress();
      const review = { ...base.review };
      if (review[id]) delete review[id];
      else review[id] = true;
      return { ...base, review };
    });
  }, []);

  const reset = useCallback(() => setState(emptyProgress()), []);

  const api = useMemo<ProgressApi>(() => ({
    state: state ?? emptyProgress(),
    markSection,
    visitSection,
    recordPractice,
    recordQuiz,
    toggleReview,
    reset,
  }), [state, markSection, visitSection, recordPractice, recordQuiz, toggleReview, reset]);

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressApi {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('ProgressProvider missing');
  return value;
}
