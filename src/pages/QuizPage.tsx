import { Link, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { findChapter } from '../lib/course';
import { QuestionCard } from '../components/QuestionCard';
import { useProgress } from '../progress-context';
import type { Question } from '../types';

export function QuizPage() {
  const { chapterId = '' } = useParams();
  const chapter = findChapter(chapterId);
  const { recordQuiz, recordPractice, state } = useProgress();
  const [results, setResults] = useState<Record<string, boolean>>({});

  const summary = useMemo(() => {
    if (!chapter) return null;
    const answered = chapter.quiz.filter((question) => results[question.id] !== undefined);
    if (answered.length === 0) return null;
    const correct = answered.filter((question) => results[question.id]).length;
    return { correct, answered: answered.length, total: chapter.quiz.length };
  }, [chapter, results]);

  useEffect(() => {
    if (!chapter) return;
    const answered = chapter.quiz.filter((item) => results[item.id] !== undefined);
    if (answered.length === chapter.quiz.length && chapter.quiz.length > 0) {
      const score = answered.filter((item) => results[item.id]).length;
      recordQuiz(chapter.id, score, chapter.quiz.length);
    }
  }, [results, chapter, recordQuiz]);

  if (!chapter) {
    return <section className="panel"><h1>找不到這一章</h1><Link to="/">返回目錄</Link></section>;
  }

  const saved = state.quizzes[chapter.id];

  const onResult = (question: Question, correct: boolean) => {
    setResults((prev) => ({ ...prev, [question.id]: correct }));
    recordPractice(question.id, correct);
  };

  return (
    <article>
      <p className="crumb"><Link to="/">目錄</Link> / 第{chapter.num}章小測</p>
      <h1>第{chapter.num}章小測：{chapter.title}</h1>
      <p>這一測綜合全章重點。每題作答後會立刻顯示對錯和解釋。全部作答後，分數會記在這部裝置上。</p>
      {saved && <p className="tip">上次成績：{saved.correct}/{saved.total}</p>}
      {summary && (
        <div className="score-banner">
          現在答對 {summary.correct} / {summary.answered}
          {summary.answered === summary.total ? '，本章小測已完成。' : `，還有 ${summary.total - summary.answered} 題。`}
        </div>
      )}
      {chapter.quiz.map((question, index) => (
        <QuestionCard
          key={question.id}
          question={question}
          index={index}
          onResult={(correct) => onResult(question, correct)}
        />
      ))}
      <p><Link className="btn" to="/">返回目錄</Link></p>
    </article>
  );
}
