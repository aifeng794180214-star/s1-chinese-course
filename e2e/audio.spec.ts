import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chapters } from '../src/data';
import { questionNarration } from '../src/lib/narration';
import { stepsFor } from '../src/lib/playSteps';
import { splitSentences } from '../src/lib/speech';

const site = 'http://127.0.0.1:4173';
const fileUrl = pathToFileURL(path.resolve('dist-single/中一中文課程.html')).href;
const stub = fs.readFileSync(path.resolve('e2e/fixtures/silence.mp3'));
const manifest = JSON.parse(fs.readFileSync(path.resolve('audio/manifest.json'), 'utf8')) as {
  items: { id: string; text: string }[];
};
const byText = new Map(manifest.items.map((item) => [item.text, item.id]));

function clipIds(text: string): string[] {
  return splitSentences(text).map((part) => {
    const id = byText.get(part);
    if (!id) throw new Error(`manifest missing ${part}`);
    return id;
  });
}

const section = chapters[0].sections[0];
const steps = stepsFor(section);
const playIds = [
  ...clipIds(steps[0].spoken),
  ...clipIds(steps[1].spoken),
  ...clipIds(steps[2].spoken),
];
const quizIds = clipIds(questionNarration(chapters[0].quiz[0]));

function plant(ids: string[]) {
  const dir = path.resolve('dist/audio');
  fs.mkdirSync(dir, { recursive: true });
  for (const id of ids) fs.writeFileSync(path.join(dir, `${id}.mp3`), stub);
}

async function installPlaybackProbe(page: Page) {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    const probe = window as Window & { __speaks?: number; __audio?: string[] };
    probe.__speaks = 0;
    probe.__audio = [];
    const voices = [{
      name: 'Google 粵語',
      lang: 'zh-HK',
      voiceURI: 'google-hk',
      localService: false,
      default: true,
    }];
    synth.getVoices = () => voices as unknown as SpeechSynthesisVoice[];
    synth.speak = (utterance: SpeechSynthesisUtterance) => {
      probe.__speaks = (probe.__speaks ?? 0) + 1;
      window.setTimeout(() => utterance.onend?.(new Event('end') as SpeechSynthesisEvent), 40);
    };
    synth.cancel = () => undefined;
    synth.pause = () => undefined;
    synth.resume = () => undefined;
    const original = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function play(this: HTMLAudioElement) {
      probe.__audio = (probe.__audio ?? []).concat(this.src);
      return original.apply(this, arguments as unknown as []);
    };
  });
}

test.beforeAll(() => {
  plant([...playIds, ...quizIds]);
});

test('website play mode and quiz use the mp3 when it exists', async ({ page }) => {
  await installPlaybackProbe(page);
  await page.goto(`${site}/#/lesson/${chapters[0].id}/${section.id}`);
  await page.getByTestId('play-open').click();
  await expect(page.getByTestId('narration-mode')).toHaveAttribute('data-engine', 'audio');
  await expect(page.getByTestId('play-title')).toHaveText('第 1 點', { timeout: 8000 });
  const played = await page.evaluate(() => (window as Window & { __audio?: string[] }).__audio ?? []);
  expect(played.some((src) => src.includes(`/audio/${playIds[0]}.mp3`))).toBe(true);
  expect(await page.evaluate(() => (window as Window & { __speaks?: number }).__speaks ?? 0)).toBe(0);

  await page.goto(`${site}/#/quiz/${chapters[0].id}`);
  await page.getByTestId('quiz-read').click();
  await expect.poll(async () => page.evaluate(() => (window as Window & { __audio?: string[] }).__audio ?? [])).toEqual(
    expect.arrayContaining([expect.stringContaining(`/audio/${quizIds[0]}.mp3`)]),
  );
});

test('missing mp3 falls back to speech and still advances', async ({ page }) => {
  await page.route('**/*.mp3', (route) => route.fulfill({ status: 404, body: '' }));
  await installPlaybackProbe(page);
  await page.goto(`${site}/#/lesson/${chapters[0].id}/${section.id}`);
  await page.getByTestId('play-open').click();
  await expect(page.getByTestId('narration-mode')).toHaveAttribute('data-engine', 'speech', { timeout: 8000 });
  await expect(page.getByTestId('play-title')).toHaveText('第 1 點', { timeout: 8000 });
  expect(await page.evaluate(() => (window as Window & { __speaks?: number }).__speaks ?? 0)).toBeGreaterThan(0);
});

test('single-file build does not request narration mp3s', async ({ page }) => {
  await installPlaybackProbe(page);
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/audio/')) audioRequests.push(request.url());
  });
  await page.goto(`${fileUrl}#/lesson/ch01/ch01-s1`);
  await page.getByTestId('play-open').click();
  await expect(page.getByTestId('narration-mode')).toHaveAttribute('data-engine', 'speech', { timeout: 8000 });
  await expect(page.getByTestId('play-title')).toHaveText('第 1 點', { timeout: 8000 });
  expect(audioRequests).toEqual([]);
});
