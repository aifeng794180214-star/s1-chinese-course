import type { Section } from '../types';

export interface PlayStep {
  kicker: string;
  title: string;
  body: string;
  spoken: string;
}

export function stepsFor(section: Section): PlayStep[] {
  const steps: PlayStep[] = [
    {
      kicker: '開始',
      title: section.title,
      body: '跟着讀一遍。每一頁都是這一節的一小步。',
      spoken: `${section.title}。跟着讀一遍。`,
    },
  ];
  section.explanation.forEach((paragraph, index) => {
    steps.push({ kicker: '講解', title: `第 ${index + 1} 點`, body: paragraph, spoken: paragraph });
  });
  section.tips?.forEach((tip) => {
    steps.push({ kicker: '記住', title: '小提示', body: tip, spoken: tip });
  });
  section.examples.forEach((example, index) => {
    steps.push({
      kicker: '例子',
      title: example.title || `例子 ${index + 1}`,
      body: `${example.text}\n${example.note}`,
      spoken: `${example.text}。${example.note}`,
    });
  });
  section.mistakes.forEach((mistake) => {
    steps.push({
      kicker: '常見錯誤',
      title: '不要這樣寫',
      body: `錯誤：${mistake.wrong}\n可以改成：${mistake.right}\n${mistake.why}`,
      spoken: `可以改成：${mistake.right}。${mistake.why}`,
    });
  });
  steps.push({
    kicker: '完成',
    title: '準備做小練習',
    body: '關掉播放模式，就可以做這一節的練習。',
    spoken: '準備做小練習。',
  });
  return steps;
}
