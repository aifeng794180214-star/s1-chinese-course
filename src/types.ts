export type Align = 'left' | 'indent' | 'right' | 'center';

export type QuestionType = 'mc' | 'fill' | 'identify' | 'fix' | 'order' | 'tf';

export interface FormatBlock {
  role: string;
  text: string;
  align: Align;
}

export interface FormatSample {
  title: string;
  caption?: string;
  blocks: FormatBlock[];
  notes?: string[];
}

export interface ExampleBlock {
  title?: string;
  text: string;
  note: string;
  passage?: string;
}

export interface Mistake {
  wrong: string;
  right: string;
  why: string;
}

export interface DataTable {
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  passage?: string;
  options?: string[];
  answerIndex?: number;
  accept?: string[];
  order?: string[];
  explanation: string;
  /** 題目故意展示錯別字或簡體，用來讓學生辨認錯誤。 */
  marksWrongExample?: boolean;
}

export interface Section {
  id: string;
  title: string;
  explanation: string[];
  tips?: string[];
  examples: ExampleBlock[];
  mistakes: Mistake[];
  practice: Question[];
  tables?: DataTable[];
  formats?: FormatSample[];
}

export interface Chapter {
  id: string;
  num: number;
  title: string;
  blurb: string;
  sections: Section[];
  quiz: Question[];
}

export interface ReviewItem {
  id: string;
  text: string;
}

export interface ReviewGroup {
  id: string;
  title: string;
  kind: 'memorize' | 'practice';
  items: ReviewItem[];
}

export interface ProgressState {
  completed: Record<string, true>;
  practice: Record<string, { correct: boolean; at: number }>;
  quizzes: Record<string, { correct: number; total: number; at: number }>;
  review: Record<string, true>;
  lastSection?: { chapterId: string; sectionId: string };
}
