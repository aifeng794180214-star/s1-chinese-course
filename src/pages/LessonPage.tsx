import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { findSection, lessonText, sectionNeighbors } from '../lib/course';
import { useProgress } from '../progress-context';
import { ReadAloud } from '../components/ReadAloud';
import { QuestionCard } from '../components/QuestionCard';
import { FormatSheet } from '../components/FormatSheet';
import { PlayMode } from '../components/PlayMode';

export function LessonPage() {
  const { chapterId = '', sectionId = '' } = useParams();
  const found = findSection(chapterId, sectionId);
  const { markSection, visitSection, recordPractice, state } = useProgress();

  useEffect(() => {
    if (chapterId && sectionId && found) visitSection(chapterId, sectionId);
  }, [chapterId, sectionId, found, visitSection]);

  if (!found) {
    return (
      <section className="panel">
        <h1>找不到這一節</h1>
        <Link to="/">返回目錄</Link>
      </section>
    );
  }

  const { chapter, section } = found;
  const neighbors = sectionNeighbors(chapter.id, section.id);
  const key = `${chapter.id}/${section.id}`;
  const done = Boolean(state.completed[key]);
  const [playing, setPlaying] = useState(false);

  return (
    <article>
      <p className="crumb">
        <Link to="/">目錄</Link> / 第{chapter.num}章 {chapter.title}
      </p>
      <h1><span className="lesson-emoji" aria-hidden="true">{['🔤', '✨', '📖', '🎨', '💛', '🔍', '🏮', '✉️', '✏️', '🧠'][chapter.num - 1]}</span>{section.title}</h1>
      <div className="speech-bar">
        <button type="button" className="btn btn-primary" onClick={() => setPlaying(true)}>播放模式</button>
        <ReadAloud text={lessonText(section)} />
      </div>
      {playing && <PlayMode section={section} onClose={() => setPlaying(false)} />}

      <section className="panel explain">
        <p className="kicker">講解</p>
        {section.explanation.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        {section.tips?.map((tip) => <p className="tip" key={tip}>{tip}</p>)}
        {section.tables?.map((table) => (
          <div key={table.title ?? table.headers.join()} className="table-wrap">
            {table.title && <h3>{table.title}</h3>}
            <table>
              <thead>
                <tr>{table.headers.map((header) => <th key={header}>{header}</th>)}</tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.join('|')}>
                    {row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      {section.formats?.map((sample) => <FormatSheet sample={sample} key={sample.title} />)}

      <section className="panel examples">
        <p className="kicker">例子</p>
        {section.examples.map((example) => (
          <div className="example" key={example.text}>
            {example.title && <h3>{example.title}</h3>}
            {example.passage && <div className="passage">{example.passage}</div>}
            <p>{example.text}</p>
            <p className="note">批註：{example.note}</p>
          </div>
        ))}
      </section>

      <section className="panel mistakes">
        <p className="kicker">常見錯誤</p>
        <p className="note">紅色標籤的句子是錯誤例子，不要照抄。</p>
        {section.mistakes.map((mistake) => (
          <div className="mistake" key={mistake.wrong}>
            <p><span className="wrong-tag">錯誤</span>{mistake.wrong}</p>
            <p><span className="right-tag">改正</span>{mistake.right}</p>
            <p>{mistake.why}</p>
          </div>
        ))}
      </section>

      <section className="panel practice">
        <p className="kicker">小練習</p>
        <p>選答後會立刻告訴你對錯，並解釋原因。答錯可以再試。</p>
        {section.practice.map((question, index) => (
          <QuestionCard
            key={question.id}
            question={question}
            index={index}
            onResult={(correct) => recordPractice(question.id, correct)}
          />
        ))}
      </section>

      <div className="panel">
        <button type="button" className="btn btn-primary" onClick={() => markSection(chapter.id, section.id)}>
          {done ? '這一節已標記為讀完' : '我讀完這一節'}
        </button>
        <div className="lesson-nav">
          {neighbors.prev ? (
            <Link className="btn" to={`/lesson/${neighbors.prev.chapterId}/${neighbors.prev.sectionId}`}>上一節：{neighbors.prev.title}</Link>
          ) : <span />}
          <Link className="btn" to={`/quiz/${chapter.id}`}>本章小測</Link>
          {neighbors.next ? (
            <Link className="btn btn-primary" to={`/lesson/${neighbors.next.chapterId}/${neighbors.next.sectionId}`}>下一節：{neighbors.next.title}</Link>
          ) : (
            <Link className="btn btn-primary" to={`/quiz/${chapter.id}`}>去小測</Link>
          )}
        </div>
      </div>
    </article>
  );
}
