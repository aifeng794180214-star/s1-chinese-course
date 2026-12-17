import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { narratedTexts } from '../src/lib/narration';

const root = resolve(import.meta.dirname, '..');
const texts = narratedTexts();
const items = texts.map((text) => {
  const id = `n${createHash('sha256').update(text).digest('hex').slice(0, 12)}`;
  return { id, text, path: `public/audio/${id}.mp3` };
});
items.sort((a, b) => a.id.localeCompare(b.id));
const manifest = {
  voice: 'zh-HK-HiuGaaiNeural',
  items,
};
const target = resolve(root, 'audio/manifest.json');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
const characters = items.reduce((sum, item) => sum + item.text.length, 0);
console.log(`utterances ${items.length}`);
console.log(`characters ${characters}`);
