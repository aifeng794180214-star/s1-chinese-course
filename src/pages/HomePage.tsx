import { Link } from 'react-router-dom';
import { chapters } from '../data';
import { allSections } from '../lib/course';
import { useProgress } from '../progress-context';

export function HomePage() {
  const { state, reset } = useProgress();
  const total = allSections().length;
  const done = allSections().filter(({ chapter, section }) => state.completed[`${chapter.id}/${section.id}`]).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const continueTarget = state.lastSection
    ? `/lesson/${state.lastSection.chapterId}/${state.lastSection.sectionId}`
    : `/lesson/${chapters[0].id}/${chapters[0].sections[0].id}`;
  const answered = Object.keys(state.practice).length;
  const quizDone = Object.keys(state.quizzes).length;
  const icons = ['🔤', '✨', '📖', '🎨', '💛', '🔍', '🏮', '✉️', '✏️', '🧠'];

  return (
    <>
      <section className="hero">
        <p className="kicker" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>中一中文科</p>
        <h1>一節一節，學懂中文</h1>
        <p>
          這是給香港中一學生的中文課程。每一節都先用淺白的話講解，再看例子、常見錯誤和小練習。
          進度保存在這部裝置裏，不用登記。
        </p>
        <div className="meter" aria-label="總進度">
          <span style={{ width: `${percent}%` }} />
        </div>
        <div className="stats">
          <span>已讀課節 {done}/{total}</span>
          <span>做過練習 {answered} 題</span>
          <span>完成測驗 {quizDone}/{chapters.length}</span>
        </div>
        <div className="hero-actions">
          <Link className="btn" to={continueTarget}>{done === 0 ? '由第一章開始' : '繼續學習'}</Link>
          <Link className="btn secondary" to="/review">打開溫習清單</Link>
          <button type="button" className="btn secondary" onClick={() => {
            if (window.confirm('要清除這部裝置上的學習進度嗎？')) reset();
          }}>清除進度</button>
        </div>
      </section>

      <div className="chapter-list">
        {chapters.map((chapter) => {
          const chapterDone = chapter.sections.filter((section) => state.completed[`${chapter.id}/${section.id}`]).length;
          const quiz = state.quizzes[chapter.id];
          return (
            <article className="chapter-card" key={chapter.id}>
              <div className="chapter-head">
                <h2><span className="num" aria-hidden="true">{icons[chapter.num - 1]}</span><span className="num">{chapter.num}</span>{chapter.title}</h2>
                <span className="pill">{chapterDone}/{chapter.sections.length}</span>
              </div>
              <p className="note">{chapter.blurb}</p>
              <div className="meter ink" aria-hidden="true">
                <span style={{ width: `${Math.round((chapterDone / chapter.sections.length) * 100)}%` }} />
              </div>
              <ol className="section-links">
                {chapter.sections.map((section) => {
                  const complete = Boolean(state.completed[`${chapter.id}/${section.id}`]);
                  return (
                    <li key={section.id}>
                      <Link to={`/lesson/${chapter.id}/${section.id}`}>
                        <span className={complete ? 'tick' : 'tick off'}>{complete ? '✓' : '○'}</span>
                        <span>{section.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              <div className="card-actions">
                <Link className="btn btn-primary" to={`/quiz/${chapter.id}`}>
                  本章小測{quiz ? `（上次 ${quiz.correct}/${quiz.total}）` : ''}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
