import { Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { allSections } from '../lib/course';
import { useProgress } from '../progress-context';
import { VoiceSettings } from './VoiceSettings';

export function Shell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { state } = useProgress();
  const total = allSections().length;
  const done = allSections().filter(({ chapter, section }) => state.completed[`${chapter.id}/${section.id}`]).length;

  return (
    <div className="shell">
      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand-mark">文</span>
          <span>
            中一中文
            <small>香港中學一年級 · 繁體課程</small>
          </span>
        </Link>
        <nav className="top-links">
          <VoiceSettings />
          <Link className="pill" to="/vocab">生字卡</Link>
          <Link className="pill" to="/review">溫習清單</Link>
          <span className="pill">進度 <strong>{done}/{total}</strong></span>
        </nav>
      </header>
      <main className="page page-enter" key={location.hash || location.pathname}>{children}</main>
      <footer className="site">各校選用的篇章不盡相同，凡涉及指定課文，以學校課本為準。本站只供學習，不會收集帳號。</footer>
    </div>
  );
}
