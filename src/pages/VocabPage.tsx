import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { allSections } from '../lib/course';

interface VocabItem {
  key: string;
  group: string;
  word: string;
  detail: { label: string; value: string }[];
}

function collectVocab(): VocabItem[] {
  const items: VocabItem[] = [];
  for (const { section } of allSections()) {
    for (const table of section.tables ?? []) {
      const headers = table.headers;
      const group = `${section.title} · ${table.title ?? '字詞表'}`;
      table.rows.forEach((row, rowIndex) => {
        const word = (row[0] ?? '').trim();
        if (!word) return;
        const detail = row.slice(1).map((value, i) => ({
          label: headers[i + 1] ?? '釋義',
          value,
        }));
        items.push({ key: `${section.id}-${rowIndex}-${word}`, group, word, detail });
      });
    }
  }
  return items;
}

export function VocabPage() {
  const items = useMemo(collectVocab, []);
  const [query, setQuery] = useState('');
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return items;
    return items.filter((it) => it.word.includes(q) || it.detail.some((d) => d.value.includes(q)));
  }, [items, query]);

  const toggle = (key: string) => {
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const groups = useMemo(() => {
    const map = new Map<string, VocabItem[]>();
    for (const it of filtered) {
      const arr = map.get(it.group) ?? [];
      arr.push(it);
      map.set(it.group, arr);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div className="vocab">
      <Link className="back" to="/">← 回首頁</Link>
      <h1>生字卡</h1>
      <p className="vocab-intro">每課的字詞表都收在這裏。點一下卡片，翻面看讀音和意思。</p>
      <div className="vocab-toolbar">
        <label className="vocab-field">
          搜尋字詞或解釋
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="例如：行、銀行、行走"
            aria-label="搜尋字詞或解釋"
          />
        </label>
      </div>

      {filtered.length === 0 && <p className="vocab-empty">沒有符合的字詞。</p>}

      {groups.map(([group, list]) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="vocab-grid">
            {list.map((it) => (
              <button
                key={it.key}
                type="button"
                className={`vocab-card${flipped.has(it.key) ? ' flipped' : ''}`}
                onClick={() => toggle(it.key)}
                aria-pressed={flipped.has(it.key)}
              >
                <span className="vocab-inner">
                  <span className="vocab-face vocab-front">
                    <span className="vocab-word">{it.word}</span>
                    <span className="vocab-hint">點一下看讀音和意思</span>
                  </span>
                  <span className="vocab-face vocab-back">
                    {it.detail.map((d) => (
                      <span key={d.label}>
                        <em>{d.label}{d.label ? '：' : ''}</em>{d.value}
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <p className="vocab-count">共 {filtered.length} 個字詞</p>
    </div>
  );
}
