import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerClips, registerMandarinClips } from './lib/audioClips';
import './index.css';

async function start() {
  if (import.meta.env.MODE !== 'single') {
    const manifest = await import('../audio/manifest.json');
    registerClips(manifest.default.items);
    try {
      const mandarin = await import('../audio/mandarin-manifest.json');
      registerMandarinClips(mandarin.default.items);
    } catch {
      // 普通話錄音尚未生成時，普通話朗讀退回瀏覽器 TTS。
    }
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
