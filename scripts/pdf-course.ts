import { chapters } from '../src/data';
import { reviewGroups } from '../src/data/review';
import { expectedLabel } from '../src/lib/grade';
import { stepsFor } from '../src/lib/playSteps';
import type { Chapter, Question, Section } from '../src/types';

export interface NumberedQuestion {
  number: number;
  kind: 'practice' | 'quiz';
  chapter: Chapter;
  section?: Section;
  question: Question;
}

const TYPE_LABEL: Record<Question['type'], string> = {
  mc: '選擇題',
  fill: '填充題',
  identify: '辨識題',
  fix: '改錯題',
  order: '排序題',
  tf: '判斷題',
};

export function practiceQuestions(): NumberedQuestion[] {
  const list: NumberedQuestion[] = [];
  let number = 1;
  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      for (const question of section.practice) {
        list.push({ number, kind: 'practice', chapter, section, question });
        number += 1;
      }
    }
  }
  return list;
}

export function quizQuestions(): NumberedQuestion[] {
  const list: NumberedQuestion[] = [];
  let number = 1;
  for (const chapter of chapters) {
    for (const question of chapter.quiz) {
      list.push({ number, kind: 'quiz', chapter, question });
      number += 1;
    }
  }
  return list;
}

export function questionKey(item: NumberedQuestion): string {
  return item.kind === 'practice' ? `【題 ${item.number}】` : `【測驗 ${item.number}】`;
}

function shuffle<T>(items: T[], seed: string): T[] {
  const copy = [...items];
  let hash = 0;
  for (const ch of seed) hash = (hash * 33 + ch.charCodeAt(0)) >>> 0;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const j = hash % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Same order the website shows, so the printed items are not the answer key. */
export function displayedOrder(question: Question): string[] {
  const items = question.order ?? [];
  if (items.length < 2) return [...items];
  const next = shuffle(items, question.id);
  if (next.every((item, index) => item === items[index])) return [...items.slice(1), items[0]];
  return next;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function paragraphs(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

function marker(id: string): string {
  return `<span class="marker">{{sec:${escapeHtml(id)}}}</span>`;
}

function pageSlot(id: string, pages?: Map<string, string>): string {
  const value = pages?.get(id) ?? '';
  return `<span class="pg">${value ? escapeHtml(value) : '　　'}</span>`;
}

export function answerText(question: Question): string {
  if (question.type === 'fill') return (question.accept ?? []).join('／');
  if (question.type === 'order') return (question.order ?? []).map((item, index) => `${index + 1}. ${item}`).join('　');
  const index = question.answerIndex ?? 0;
  const letter = String.fromCharCode(65 + index);
  return `${letter}　${question.options?.[index] ?? expectedLabel(question)}`;
}

function optionsHtml(question: Question): string {
  if (question.type === 'order') {
    const items = displayedOrder(question).map((item) => `<li>${paragraphs(item)}</li>`).join('');
    return `<p class="hint">請把下列各項排成正確次序（下面的次序不是答案）。</p><ol class="order">${items}</ol>`;
  }
  const options = question.type === 'tf' ? (question.options ?? ['對', '錯']) : (question.options ?? []);
  if (options.length === 0) return '';
  const items = options.map((option, index) => `<li><span class="letter">${String.fromCharCode(65 + index)}.</span> ${paragraphs(option)}</li>`).join('');
  return `<ul class="options">${items}</ul>`;
}

function questionBlock(item: NumberedQuestion, withAnswer: boolean): string {
  const question = item.question;
  const passage = question.passage ? `<blockquote>${paragraphs(question.passage)}</blockquote>` : '';
  const answer = withAnswer
    ? `<p class="answer"><span class="tag">【參考答案】</span>${paragraphs(answerText(question))}</p><p class="explain">解釋：${paragraphs(question.explanation)}</p>`
    : optionsHtml(question);
  return `<article class="q">
    <h4>${questionKey(item)} ${TYPE_LABEL[question.type]}</h4>
    <p class="prompt">${paragraphs(question.prompt)}</p>
    ${passage}
    ${answer}
  </article>`;
}

function lessonHtml(section: Section): string {
  const explanation = section.explanation.map((paragraph) => `<p>${paragraphs(paragraph)}</p>`).join('');
  const tips = section.tips?.length
    ? `<h4>小提示</h4>${section.tips.map((tip) => `<p>${paragraphs(tip)}</p>`).join('')}`
    : '';
  const tables = (section.tables ?? []).map((table) => {
    const head = table.headers.map((cell) => `<th>${paragraphs(cell)}</th>`).join('');
    const rows = table.rows.map((row) => `<tr>${row.map((cell) => `<td>${paragraphs(cell)}</td>`).join('')}</tr>`).join('');
    return `<table><caption>${paragraphs(table.title ?? '')}</caption><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }).join('');
  const examples = section.examples.map((example, index) => `
    <div class="example">
      <p class="label">${paragraphs(example.title || `例子 ${index + 1}`)}</p>
      <p>${paragraphs(example.text)}</p>
      <p class="note">批註：${paragraphs(example.note)}</p>
    </div>`).join('');
  const mistakes = section.mistakes.map((mistake) => `
    <div class="mistake">
      <p>錯誤寫法：${paragraphs(mistake.wrong)}</p>
      <p>可以改成：${paragraphs(mistake.right)}</p>
      <p class="note">${paragraphs(mistake.why)}</p>
    </div>`).join('');
  const formats = (section.formats ?? []).map((format) => {
    const blocks = format.blocks.map((block) => `
      <div class="format-row ${block.align}">
        <span class="role">${paragraphs(block.role)}</span>
        <p>${paragraphs(block.text)}</p>
      </div>`).join('');
    const notes = (format.notes ?? []).map((note) => `<li>${paragraphs(note)}</li>`).join('');
    return `<figure class="sheet">
      <figcaption>${paragraphs(format.title)}</figcaption>
      ${format.caption ? `<p class="note">${paragraphs(format.caption)}</p>` : ''}
      <div class="paper">${blocks}</div>
      ${notes ? `<ul>${notes}</ul>` : ''}
    </figure>`;
  }).join('');
  const steps = stepsFor(section).map((step) => `
    <li>
      <p class="label">${paragraphs(step.kicker)}　${paragraphs(step.title)}</p>
      <p>${paragraphs(step.body)}</p>
    </li>`).join('');
  return `<h4>講解</h4>${explanation}${tips}${tables}
    <h4>例子</h4>${examples}
    <h4>常見錯誤</h4>${mistakes}
    ${formats}
    <h4>播放步驟</h4>
    <ol class="steps">${steps}</ol>`;
}

function tocHtml(pages?: Map<string, string>): string {
  const chaptersHtml = chapters.map((chapter) => {
    const sections = chapter.sections.map((section, index) => `
      <p class="toc-sec"><span>${chapter.num}.${index + 1}　${escapeHtml(section.title)}</span>${pageSlot(section.id, pages)}</p>`).join('');
    const quiz = `<p class="toc-sec"><span>第${chapter.num}章測驗</span>${pageSlot(`quiz-${chapter.id}`, pages)}</p>`;
    return `<p class="toc-ch"><span>第${chapter.num}章　${escapeHtml(chapter.title)}</span>${pageSlot(chapter.id, pages)}</p>${sections}${quiz}`;
  }).join('');
  return `<nav class="toc"><h2>目錄</h2>${chaptersHtml}<p class="toc-ch"><span>溫習清單</span>${pageSlot('review', pages)}</p></nav>`;
}

function answerTocHtml(practice: NumberedQuestion[], quizzes: NumberedQuestion[], pages?: Map<string, string>): string {
  const chaptersHtml = chapters.map((chapter) => {
    const sections = chapter.sections.map((section, index) => {
      const items = practice.filter((item) => item.section?.id === section.id);
      const range = items.length ? `題 ${items[0].number}–${items[items.length - 1].number}` : '';
      return `<p class="toc-sec"><span>${chapter.num}.${index + 1}　${escapeHtml(section.title)}　${range}</span>${pageSlot(section.id, pages)}</p>`;
    }).join('');
    const quizItems = quizzes.filter((item) => item.chapter.id === chapter.id);
    const quizRange = quizItems.length ? `測驗 ${quizItems[0].number}–${quizItems[quizItems.length - 1].number}` : '';
    return `<p class="toc-ch"><span>第${chapter.num}章　${escapeHtml(chapter.title)}</span>${pageSlot(chapter.id, pages)}</p>${sections}
      <p class="toc-sec"><span>第${chapter.num}章測驗　${quizRange}</span>${pageSlot(`quiz-${chapter.id}`, pages)}</p>`;
  }).join('');
  return `<nav class="toc"><h2>目錄</h2>${chaptersHtml}</nav>`;
}

const CSS = `
@page { size: A4; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: "Noto Sans TC", "Noto Sans", sans-serif;
  font-size: 11pt;
  line-height: 1.7;
  color: #1c1917;
}
h1, h2, h3, h4 { line-height: 1.35; page-break-after: avoid; }
h1 { font-size: 22pt; font-weight: 700; margin: 0 0 8pt; }
h2 { font-size: 16pt; margin: 18pt 0 8pt; border-bottom: 1px solid #d6d3d1; padding-bottom: 4pt; }
h3 { font-size: 13pt; margin: 14pt 0 6pt; }
h4 { font-size: 11pt; margin: 11pt 0 4pt; }
p { margin: 0 0 6pt; }
.cover { page-break-after: always; min-height: 240mm; padding-top: 28mm; }
.cover h1 { font-size: 28pt; }
.cover .sub { font-size: 16pt; color: #44403c; margin-bottom: 18pt; }
.meta { font-size: 11pt; color: #44403c; }
.toc { page-break-after: always; }
.toc-ch, .toc-sec { display: flex; justify-content: space-between; gap: 12pt; margin: 0; }
.toc-ch { font-weight: 700; margin-top: 8pt; }
.toc-sec { padding-left: 14pt; }
.pg { min-width: 3em; text-align: right; font-variant-numeric: tabular-nums; }
.marker { font-size: 8pt; color: #ffffff; }
.note, .hint, .label, .role { color: #44403c; }
.label, .role { font-size: 9pt; }
table { width: 100%; border-collapse: collapse; margin: 6pt 0 10pt; page-break-inside: avoid; }
th, td { border: 1px solid #d6d3d1; padding: 4pt 6pt; vertical-align: top; text-align: left; font-size: 11pt; }
th { background: #f5f5f4; }
caption { caption-side: top; text-align: left; font-weight: 700; margin-bottom: 3pt; }
.example, .mistake, .q, .sheet { page-break-inside: avoid; margin: 0 0 8pt; }
.mistake { border-left: 3pt solid #d6d3d1; padding-left: 8pt; }
.sheet { border: 1px solid #d6d3d1; padding: 8pt 10pt; }
.paper { background: #fafaf9; padding: 8pt; margin: 4pt 0; }
.format-row { margin: 0 0 4pt; }
.format-row.indent p { text-indent: 2em; }
.format-row.right p { text-align: right; }
.format-row.center p { text-align: center; }
.q { border-top: 1px solid #e7e5e4; padding-top: 6pt; }
.options, .order, .steps { margin: 4pt 0 6pt; padding-left: 1.4em; }
.options { list-style: none; padding-left: 0; }
.letter { font-weight: 700; }
blockquote { margin: 4pt 0 6pt; padding: 4pt 8pt; background: #fafaf9; }
.answer { font-weight: 700; }
.tag { font-weight: 700; }
.explain { margin-top: 2pt; }
`;

function shell(title: string, body: string, fontCss: string): string {
  return `<!DOCTYPE html>
<html lang="zh-Hant-HK">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>${fontCss}${CSS}</style>
</head>
<body>${body}</body>
</html>`;
}

export function courseDocument(fontCss: string, pages?: Map<string, string>): string {
  const practice = practiceQuestions();
  const quizzes = quizQuestions();
  const bySection = new Map<string, NumberedQuestion[]>();
  for (const item of practice) {
    const id = item.section?.id ?? '';
    const list = bySection.get(id) ?? [];
    list.push(item);
    bySection.set(id, list);
  }
  const chaptersHtml = chapters.map((chapter) => {
    const sections = chapter.sections.map((section, index) => {
      const questions = (bySection.get(section.id) ?? []).map((item) => questionBlock(item, false)).join('');
      return `<section>
        <h3>${marker(section.id)}${chapter.num}.${index + 1}　${escapeHtml(section.title)}</h3>
        ${lessonHtml(section)}
        <h4>小練習</h4>
        ${questions}
      </section>`;
    }).join('');
    const quiz = chapter.quiz.map((question) => {
      const item = quizzes.find((entry) => entry.question.id === question.id);
      return item ? questionBlock(item, false) : '';
    }).join('');
    return `<section>
      <h2>${marker(chapter.id)}第${chapter.num}章　${escapeHtml(chapter.title)}</h2>
      <p>${paragraphs(chapter.blurb)}</p>
      ${sections}
      <h3>${marker(`quiz-${chapter.id}`)}第${chapter.num}章測驗</h3>
      ${quiz}
    </section>`;
  }).join('');
  const review = reviewGroups.map((group) => {
    const items = group.items.map((item) => `<li>${paragraphs(item.text)}</li>`).join('');
    return `<h3>${escapeHtml(group.title)}</h3><ul>${items}</ul>`;
  }).join('');
  const body = `
    <section class="cover">
      <p class="meta">香港中學一年級 · 繁體中文</p>
      <h1>中一中文課程</h1>
      <p class="sub">課程與練習題</p>
      <p>十章、八十八節。練習題共 ${practice.length} 題，題號是【題 1】至【題 ${practice.length}】。每章後面另有本章測驗，題號是【測驗 1】起，不計入這 ${practice.length} 題。</p>
      <p>這一冊有課文、例子、常見錯誤、播放步驟和題目，沒有答案。答案和解釋在《答案與解釋》。</p>
      <p class="meta">課文是為這一課程寫的。學校篇章和實用文格式，以學校課本和老師的要求為準。</p>
    </section>
    ${tocHtml(pages)}
    ${chaptersHtml}
    <section><h2>${marker('review')}溫習清單</h2>${review}</section>`;
  return shell('中一中文課程　課程與練習題', body, fontCss);
}

export function answerDocument(fontCss: string, pages?: Map<string, string>): string {
  const practice = practiceQuestions();
  const quizzes = quizQuestions();
  const chaptersHtml = chapters.map((chapter) => {
    const sections = chapter.sections.map((section, index) => {
      const questions = practice
        .filter((item) => item.section?.id === section.id)
        .map((item) => questionBlock(item, true))
        .join('');
      return `<section>
        <h3>${marker(section.id)}${chapter.num}.${index + 1}　${escapeHtml(section.title)}</h3>
        ${questions}
      </section>`;
    }).join('');
    const quiz = quizzes
      .filter((item) => item.chapter.id === chapter.id)
      .map((item) => questionBlock(item, true))
      .join('');
    return `<section>
      <h2>${marker(chapter.id)}第${chapter.num}章　${escapeHtml(chapter.title)}</h2>
      ${sections}
      <h3>${marker(`quiz-${chapter.id}`)}第${chapter.num}章測驗</h3>
      ${quiz}
    </section>`;
  }).join('');
  const body = `
    <section class="cover">
      <p class="meta">香港中學一年級 · 繁體中文</p>
      <h1>中一中文課程</h1>
      <p class="sub">答案與解釋</p>
      <p>題號和《課程與練習題》相同。【題 1】至【題 ${practice.length}】是各節練習，【測驗 1】至【測驗 ${quizzes.length}】是各章測驗。</p>
      <p>填充題若有多於一個可接受的寫法，用「／」分開。排序題的編號是正確次序。</p>
    </section>
    ${answerTocHtml(practice, quizzes, pages)}
    ${chaptersHtml}`;
  return shell('中一中文課程　答案與解釋', body, fontCss);
}

export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}
