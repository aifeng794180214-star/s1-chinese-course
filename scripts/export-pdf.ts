import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { fontCodePoints } from './cmap';
import {
  answerDocument,
  courseDocument,
  practiceQuestions,
  quizQuestions,
  visibleText,
} from './pdf-course';

const root = path.resolve(import.meta.dirname, '..');
const fontDir = path.join(root, 'fonts');
const outDir = path.join(root, 'export');
const artifactDir = '/opt/cursor/artifacts';

const FONTS = [
  {
    file: 'NotoSansCJKtc-Regular.otf',
    url: 'https://github.com/notofonts/noto-cjk/raw/Sans2.004/Sans/OTF/TraditionalChinese/NotoSansCJKtc-Regular.otf',
    sha256: 'dce08bd4fd91aa8aa76ed8fea4b694c2dfb8550f67871e326843212ddbeb88b4',
  },
  {
    file: 'NotoSans-Regular.ttf',
    url: 'https://github.com/googlefonts/noto-fonts/raw/main/hinted/ttf/NotoSans/NotoSans-Regular.ttf',
    sha256: 'b85c38ecea8a7cfb39c24e395a4007474fa5a4fc864f6ee33309eb4948d232d5',
  },
];

function sha256(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

async function ensureFonts(): Promise<string[]> {
  mkdirSync(fontDir, { recursive: true });
  const paths: string[] = [];
  for (const font of FONTS) {
    const dest = path.join(fontDir, font.file);
    if (!existsSync(dest) || sha256(dest) !== font.sha256) {
      console.log(`downloading ${font.file}`);
      const response = await fetch(font.url);
      if (!response.ok) throw new Error(`Could not download ${font.url}: ${response.status}`);
      writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
      if (sha256(dest) !== font.sha256) throw new Error(`Checksum mismatch for ${font.file}`);
    }
    paths.push(dest);
  }
  return paths;
}

function fontFaceCss(cjkPath: string, sansPath: string): string {
  return `@font-face { font-family: "Noto Sans TC"; src: url("${pathToFileURL(cjkPath).href}") format("opentype"); font-weight: 400; font-style: normal; }
@font-face { font-family: "Noto Sans"; src: url("${pathToFileURL(sansPath).href}") format("truetype"); font-weight: 400; font-style: normal; }`;
}

function assertGlyphs(text: string, covered: Set<number>) {
  const missing = new Set<string>();
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 32 || ch === '\u00a0' || ch === '\u3000') continue;
    if (!covered.has(code)) missing.add(ch);
  }
  if (missing.size > 0) {
    throw new Error(`Font is missing ${missing.size} characters: ${[...missing].slice(0, 40).join(' ')}`);
  }
}

function pdfText(file: string): string {
  const result = spawnSync('pdftotext', ['-enc', 'UTF-8', '-layout', file, '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(result.stderr || `pdftotext failed for ${file}`);
  return result.stdout;
}

function pageCount(file: string): number {
  const result = spawnSync('pdfinfo', [file], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr || `pdfinfo failed for ${file}`);
  const match = result.stdout.match(/Pages:\s+(\d+)/);
  if (!match) throw new Error(`No page count in ${file}`);
  return Number(match[1]);
}

function markerPages(text: string): Map<string, string> {
  const pages = text.split('\f');
  const found = new Map<string, string>();
  pages.forEach((page, index) => {
    for (const match of page.matchAll(/\{\{sec:([^}]+)\}\}/g)) {
      if (!found.has(match[1])) found.set(match[1], String(index + 1));
    }
  });
  return found;
}

function countKey(text: string, key: string): number {
  return text.split(key).length - 1;
}

function assertPdf(text: string, kind: 'course' | 'answer') {
  const practice = practiceQuestions();
  const quizzes = quizQuestions();
  const missing: string[] = [];
  for (const item of practice) {
    const key = `【題 ${item.number}】`;
    if (countKey(text, key) < 1) missing.push(key);
  }
  for (const item of quizzes) {
    const key = `【測驗 ${item.number}】`;
    if (countKey(text, key) < 1) missing.push(key);
  }
  if (missing.length > 0) throw new Error(`${kind} PDF is missing ${missing.slice(0, 8).join(', ')}`);
  if (kind === 'course' && text.includes('【參考答案】')) throw new Error('Course PDF contains answers');
  if (kind === 'answer' && countKey(text, '【參考答案】') < practice.length + quizzes.length) {
    throw new Error('Answer PDF is missing reference answers');
  }
  for (const chapter of practice.map((item) => item.chapter).filter((chapter, index, list) => list.findIndex((item) => item.id === chapter.id) === index)) {
    if (!text.includes(chapter.title)) throw new Error(`Missing chapter ${chapter.title}`);
  }
  for (const item of practice) {
    if (!text.includes(`{{sec:${item.section?.id}}}`)) missing.push(item.section?.id ?? '');
  }
  const absentSections = [...new Set(missing)];
  if (absentSections.length > 0) throw new Error(`${kind} PDF is missing sections ${absentSections.slice(0, 8).join(', ')}`);
}

async function renderPdf(browser: Awaited<ReturnType<typeof chromium.launch>>, html: string, htmlPath: string, pdfPath: string) {
  writeFileSync(htmlPath, html, 'utf8');
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const tc = document.fonts.check('11pt "Noto Sans TC"');
    const sans = document.fonts.check('11pt "Noto Sans"');
    if (!tc || !sans) throw new Error(`CJK font did not load (tc=${tc}, sans=${sans})`);
  });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: '<div style="width:100%; font-size:9pt; text-align:center; color:#444; font-family: sans-serif;"><span class="pageNumber"></span></div>',
    margin: { top: '14mm', bottom: '16mm', left: '15mm', right: '15mm' },
  });
  await page.close();
}

async function writeBook(
  browser: Awaited<ReturnType<typeof chromium.launch>>,
  kind: 'course' | 'answer',
  fontCss: string,
  fileName: string,
) {
  const make = (pages?: Map<string, string>) => (kind === 'course' ? courseDocument(fontCss, pages) : answerDocument(fontCss, pages));
  const draftPdf = path.join(outDir, `.draft-${kind}.pdf`);
  const draftHtml = path.join(outDir, `.draft-${kind}.html`);
  await renderPdf(browser, make(), draftHtml, draftPdf);
  const draftText = pdfText(draftPdf);
  const pages = markerPages(draftText);
  if (pages.size < 88) throw new Error(`${kind} draft only located ${pages.size} section markers`);
  const finalPdf = path.join(outDir, fileName);
  const finalHtml = path.join(outDir, `${kind}.html`);
  await renderPdf(browser, make(pages), finalHtml, finalPdf);
  const text = pdfText(finalPdf);
  assertPdf(text, kind);
  const pagesInToc = markerPages(text);
  const sample = pagesInToc.get('ch01-s1');
  if (!sample) throw new Error(`${kind} final PDF lost section markers`);
  if (kind === 'course' && !text.includes(`字音與字形`) ) throw new Error('Course PDF is missing a section title');
  const info = pageCount(finalPdf);
  const fonts = spawnSync('pdffonts', [finalPdf], { encoding: 'utf8' });
  if (fonts.status !== 0 || !fonts.stdout.includes('NotoSansCJKtc')) {
    throw new Error(`Expected the embedded Noto Sans CJK TC font in ${fileName}:\n${fonts.stdout}`);
  }
  return { file: finalPdf, pages: info, bytes: readFileSync(finalPdf).length, text };
}

async function main() {
  const [cjkPath, sansPath] = await ensureFonts();
  const covered = fontCodePoints(cjkPath);
  for (const code of fontCodePoints(sansPath)) covered.add(code);
  const fontCss = fontFaceCss(cjkPath, sansPath);
  assertGlyphs(visibleText(courseDocument(fontCss)), covered);
  assertGlyphs(visibleText(answerDocument(fontCss)), covered);
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const course = await writeBook(browser, 'course', fontCss, '中一中文課程_課程與練習題.pdf');
    const answers = await writeBook(browser, 'answer', fontCss, '中一中文課程_答案與解釋.pdf');
    if (existsSync(artifactDir)) {
      copyFileSync(course.file, path.join(artifactDir, path.basename(course.file)));
      copyFileSync(answers.file, path.join(artifactDir, path.basename(answers.file)));
    }
    console.log(`course pages ${course.pages} bytes ${course.bytes}`);
    console.log(`answers pages ${answers.pages} bytes ${answers.bytes}`);
    console.log(`practice questions ${practiceQuestions().length}`);
    console.log(`quiz questions ${quizQuestions().length}`);
  } finally {
    await browser.close();
  }
}

void main();
