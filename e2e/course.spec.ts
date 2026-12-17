import { expect, test, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const fileUrl = pathToFileURL(path.resolve('dist-single/中一中文課程.html')).href;

async function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function installSpeech(page: Page, mode: 'mock' | 'none') {
  await page.addInitScript(mode === 'mock' ? mockSpeech : emptySpeech);
}

function mockSpeech() {
  const voices = [{
    name: 'Microsoft HiuMaan Online (Natural)',
    lang: 'zh-HK',
    voiceURI: 'hk-natural',
    localService: true,
    default: true,
  }];
  const synth = window.speechSynthesis;
  synth.getVoices = () => voices as unknown as SpeechSynthesisVoice[];
  synth.speak = (utterance: SpeechSynthesisUtterance) => {
    window.setTimeout(() => utterance.onend?.(new Event('end') as SpeechSynthesisEvent), 30);
  };
  synth.cancel = () => undefined;
  synth.pause = () => undefined;
  synth.resume = () => undefined;
}

function emptySpeech() {
  const synth = window.speechSynthesis;
  synth.getVoices = () => [];
  synth.speak = () => { throw new Error('no-voice'); };
  synth.cancel = () => undefined;
  synth.pause = () => undefined;
  synth.resume = () => undefined;
}

test.describe('single file course', () => {
  test('home map, lessons, quiz and saved progress', async ({ page }) => {
    const errors = await trackErrors(page);
    await installSpeech(page, 'mock');
    await page.goto(fileUrl);
    await expect(page.getByTestId('level-map')).toBeVisible();
    await expect(page.getByRole('heading', { name: '一關一關，學懂中文' })).toBeVisible();
    await page.screenshot({ path: 'e2e-screenshots/home-map.png' });

    for (let chapter = 1; chapter <= 10; chapter += 1) {
      await page.getByTestId(`level-${chapter}`).click();
      await expect(page.getByTestId('level-panel')).toBeVisible();
    }

    await page.getByTestId('level-1').click();
    await page.getByRole('link', { name: '字音與字形' }).click();
    await expect(page.getByRole('heading', { name: '字音與字形' })).toBeVisible();
    await page.screenshot({ path: 'e2e-screenshots/lesson.png' });
    await page.getByRole('link', { name: /下一節/ }).click();
    await expect(page.getByRole('heading', { name: '詞語與成語' })).toBeVisible();
    await page.getByRole('link', { name: /上一節/ }).click();
    await expect(page.getByRole('heading', { name: '字音與字形' })).toBeVisible();

    await page.getByRole('button', { name: '我讀完這一節' }).click();
    await expect(page.getByRole('button', { name: '這一節已標記為讀完' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: '字音與字形' })).toBeVisible();
    const saved = await page.evaluate(() => localStorage.getItem('s1-chinese-course-progress-v1'));
    expect(saved).toContain('ch01/ch01-s1');

    await page.goto(fileUrl);
    await expect(page.locator('.level-item.lit')).toHaveCount(0);

    await page.goto(`${fileUrl}#/quiz/ch01`);
    await expect(page.getByTestId('quiz-card')).toBeVisible();
    await page.getByRole('button', { name: '快樂' }).click();
    await expect(page.getByText('未答對。')).toBeVisible();
    await page.screenshot({ path: 'e2e-screenshots/quiz-card.png' });
    await expect(page.getByTestId('streak')).toHaveText('連續 0');
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-progress')).toHaveText('第 2 / 8 題');
    await page.getByRole('button', { name: '做錯了要按部就班地亡羊補牢，及時改正。' }).click();
    await expect(page.getByText('答對了！')).toBeVisible();
    await expect(page.getByTestId('streak')).toHaveText('連續 1');
    for (let step = 0; step < 6; step += 1) {
      await page.getByTestId('quiz-next').click();
      const choice = page.locator('[data-testid="quiz-card"] .choice');
      if (await choice.count()) await choice.first().click();
      else await page.getByRole('button', { name: '查看對錯' }).click();
    }
    await page.getByTestId('quiz-next').click();
    await expect(page.getByTestId('quiz-results')).toBeVisible();
    await expect(page.getByTestId('quiz-score')).toContainText('/ 8');
    await page.screenshot({ path: 'e2e-screenshots/quiz-results.png' });

    expect(errors).toEqual([]);
  });

  test('play mode advances with mocked speech and keeps controls', async ({ page }) => {
    const errors = await trackErrors(page);
    await installSpeech(page, 'mock');
    await page.goto(`${fileUrl}#/lesson/ch01/ch01-s1`);
    await page.getByTestId('play-open').click();
    await expect(page.getByTestId('play-mode')).toBeVisible();
    await expect(page.getByTestId('play-title')).toHaveText('字音與字形');
    await expect(page.getByTestId('play-title')).toHaveText('第 1 點', { timeout: 8000 });
    await page.screenshot({ path: 'e2e-screenshots/play-mode.png' });
    await page.getByTestId('play-toggle').click();
    await page.waitForTimeout(1800);
    await expect(page.getByTestId('play-title')).toHaveText('第 1 點');
    await page.getByTestId('play-next').click();
    await expect(page.getByTestId('play-title')).toHaveText('第 2 點');
    await page.getByTestId('play-prev').click();
    await expect(page.getByTestId('play-title')).toHaveText('第 1 點');
    await page.getByRole('button', { name: '關閉' }).click();
    await page.getByText('語音', { exact: true }).click();
    await page.getByTestId('try-voice').click();
    await page.getByTestId('voice-select').selectOption('hk-natural');
    await page.reload();
    await page.getByText('語音', { exact: true }).click();
    await expect(page.getByTestId('voice-select')).toHaveValue('hk-natural');
    expect(errors).toEqual([]);
  });

  test('play mode still advances when speech is unavailable', async ({ page }) => {
    const errors = await trackErrors(page);
    await installSpeech(page, 'none');
    await page.goto(`${fileUrl}#/lesson/ch01/ch01-s1`);
    await page.getByTestId('play-open').click();
    await expect(page.getByTestId('play-title')).toHaveText('字音與字形');
    await expect(page.getByTestId('speech-message').first()).toContainText('設定 > 時間與語言 > 語音');
    await expect(page.getByTestId('play-title')).toHaveText('第 1 點', { timeout: 12000 });
    await page.getByTestId('play-next').click();
    await expect(page.getByTestId('play-title')).not.toHaveText('第 1 點');
    expect(errors.filter((error) => !error.includes('no-voice'))).toEqual([]);
  });

  test('mobile home does not overflow', async ({ page }) => {
    const errors = await trackErrors(page);
    await installSpeech(page, 'mock');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(fileUrl);
    await expect(page.getByTestId('level-map')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.getByTestId('level-3').click();
    await expect(page.getByTestId('level-panel')).toBeVisible();
    await page.screenshot({ path: 'e2e-screenshots/mobile-home.png' });
    expect(errors).toEqual([]);
  });
});
