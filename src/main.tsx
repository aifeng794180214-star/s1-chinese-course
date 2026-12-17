import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerClips } from './lib/audioClips';
import './index.css';

async function start() {
  if (import.meta.env.MODE !== 'single') {
    const manifest = await import('../audio/manifest.json');
    registerClips(manifest.default.items);
  }
  const root = document.getElementById('root');
  if (!root) throw new Error('找不到頁面根節點');
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start();
