import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { findChapter } from '../lib/course';
import { QuestionCard } from '../components/QuestionCard';
import { useProgress } from '../progress-context';
import { Mascot } from '../components/Mascot';

export function QuizPage() {
  const { chapterId = '' } = useParams();
  const chapter = findChapter(chapterId);
  const { recordQuiz, recordPractice } = useProgress();
  const [cursor, setCursor] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [locked, setLocked] = useState(false);
  const [finished, setFinished] = useState(false);

  if (!chapter) {
    return <section className="panel"><h1>找不到這一章</h1><Link to="/">返回地圖</Link></section>;
  }

  const question = chapter.quiz[cursor];
  const total = chapter.quiz.length;

  const restart = () => {
    setCursor(0);
    setScore(0);
    setStreak(0);
    setBest(0);
    setLocked(false);
    setFinished(false);
  };

  if (finished) {
    return (
      <article className="quiz-results" data-testid="quiz-results">
        <Mascot chapter={chapter.num} lit={score >= Math.ceil(total / 2)} />
        <p className="kicker">第 {chapter.num} 關</p>
        <h1>小測完成</h1>
        <p className="quiz-score" data-testid="quiz-score">{score} / {total}</p>
        <p>最長連續答對 <strong data-testid="quiz-best">{best}</strong> 題</p>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={restart}>再測一次</button>
          <Link className="btn" to="/">返回地圖</Link>
        </div>
      </article>
    );
  }

  return (
    <article className="quiz-flow">
      <p className="crumb"><Link to="/">地圖</Link> / 第{chapter.num}關小測</p>
      <div className="quiz-status">
        <span data-testid="quiz-progress">第 {cursor + 1} / {total} 題</span>
        <span>得分 {score}</span>
        <span data-testid="streak">連續 {streak}</span>
      </div>
      <div className="meter" aria-hidden="true">
        <span style={{ width: `${(cursor / total) * 100}%` }} />
      </div>
      <QuestionCard
        key={question.id}
        question={question}
        index={cursor}
        large
        onResult={(correct) => {
          if (locked) return;
          setLocked(true);
          const nextStreak = correct ? streak + 1 : 0;
          const nextScore = score + (correct ? 1 : 0);
          const nextBest = Math.max(best, nextStreak);
          setScore(nextScore);
          setStreak(nextStreak);
          setBest(nextBest);
          recordPractice(question.id, correct);
          if (cursor + 1 === total) recordQuiz(chapter.id, nextScore, total);
        }}
      />
      {locked && (
        <button
          type="button"
          className="btn btn-primary quiz-next"
          data-testid="quiz-next"
          onClick={() => {
            if (cursor + 1 >= total) setFinished(true);
            else {
              setCursor((value) => value + 1);
              setLocked(false);
            }
          }}
        >
          {cursor + 1 >= total ? '看成績' : '下一題'}
        </button>
      )}
    </article>
  );
}
