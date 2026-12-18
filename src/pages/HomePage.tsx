import { useState } from 'react';
import { Link } from 'react-router-dom';
import { chapters } from '../data';
import { allSections } from '../lib/course';
import { useProgress } from '../progress-context';
import { Mascot } from '../components/Mascot';

export function HomePage() {
  const { state, reset } = useProgress();
  const [openId, setOpenId] = useState(chapters[0]?.id ?? '');
  const total = allSections().length;
  const done = allSections().filter(({ chapter, section }) => state.completed[`${chapter.id}/${section.id}`]).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const continueTarget = state.lastSection
    ? `/lesson/${state.lastSection.chapterId}/${state.lastSection.sectionId}`
    : `/lesson/${chapters[0].id}/${chapters[0].sections[0].id}`;

  return (
    <>
      <section className="hero">
        <p className="kicker">中一中文科</p>
        <h1>一關一關，學懂中文</h1>
        <p>十個關卡，由字詞走到閱讀。完成一整關，地圖上的角色就會亮起來。</p>
        <div className="meter" aria-label="總進度">
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="hero-stat">已完成 {done}/{total} 節</p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to={continueTarget}>{done === 0 ? '由第一關開始' : '繼續學習'}</Link>
          <Link className="btn" to="/vocab">生字卡</Link>
          <Link className="btn" to="/review">溫習清單</Link>
          <button type="button" className="btn" onClick={() => {
            if (window.confirm('要清除這部裝置上的學習進度嗎？')) reset();
          }}>清除進度</button>
        </div>
      </section>

      <ol className="level-map" data-testid="level-map">
        {chapters.map((chapter) => {
          const chapterDone = chapter.sections.filter((section) => state.completed[`${chapter.id}/${section.id}`]).length;
          const lit = chapterDone === chapter.sections.length && chapter.sections.length > 0;
          const open = openId === chapter.id;
          return (
            <li key={chapter.id} className={lit ? 'level-item lit' : 'level-item'}>
              <button
                type="button"
                className="level"
                data-testid={`level-${chapter.num}`}
                aria-expanded={open}
                onClick={() => setOpenId(chapter.id)}
              >
                <Mascot chapter={chapter.num} lit={lit} />
                <span>
                  <small>第 {chapter.num} 關{lit ? ' · 已完成' : ''}</small>
                  <strong>{chapter.title}</strong>
                </span>
                <em>{chapterDone}/{chapter.sections.length}</em>
              </button>
              {open && (
                <div className="level-panel" data-testid="level-panel">
                  <p>{chapter.blurb}</p>
                  <ol>
                    {chapter.sections.map((section) => {
                      const complete = Boolean(state.completed[`${chapter.id}/${section.id}`]);
                      return (
                        <li key={section.id}>
                          <Link to={`/lesson/${chapter.id}/${section.id}`}>
                            <span>{complete ? '✓' : '○'}</span>
                            {section.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                  <Link className="btn btn-primary" to={`/quiz/${chapter.id}`}>本章小測</Link>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
