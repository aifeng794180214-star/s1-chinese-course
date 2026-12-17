import { Link } from 'react-router-dom';
import { reviewGroups } from '../data/review';
import { useProgress } from '../progress-context';

export function ReviewPage() {
  const { state, toggleReview } = useProgress();
  const all = reviewGroups.flatMap((group) => group.items);
  const done = all.filter((item) => state.review[item.id]).length;

  return (
    <article>
      <p className="crumb"><Link to="/">目錄</Link> / 溫習清單</p>
      <h1>溫習清單</h1>
      <p>
        左邊一欄是要記熟的知識，右邊的做法是要動手寫的練習。做完一項，就在方格按一下。
        勾選只存在這部裝置，可以隨時改回來。
      </p>
      <div className="meter ink" aria-label="清單進度">
        <span style={{ width: `${all.length ? Math.round((done / all.length) * 100) : 0}%` }} />
      </div>
      <p className="note">已勾選 {done}/{all.length}</p>
      {reviewGroups.map((group) => (
        <section className="panel" key={group.id}>
          <p className="kicker">{group.kind === 'memorize' ? '要記熟' : '要多寫'}</p>
          <h2>{group.title}</h2>
          <ul className="check-list">
            {group.items.map((item) => {
              const on = Boolean(state.review[item.id]);
              return (
                <li key={item.id}>
                  <button type="button" className="check-row" onClick={() => toggleReview(item.id)} aria-pressed={on}>
                    <span className={on ? 'box on' : 'box'}>{on ? '✓' : ''}</span>
                    <span>{item.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="tip">記熟格式和定義之後，最重要是動筆。每星期寫一至兩篇短文或實用文，請老師或家長看看。多讀、多寫、多改，中文就會慢慢進步。</p>
    </article>
  );
}
