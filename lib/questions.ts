import rawQuestions from '@/data/questions.json';

export interface TheoryQuestion {
  id: string;
  chapter: number;
  chapterTitle: string;
  section: string;
  page: number;
  title: string;
  perspective: 'topdown' | 'sideview';
  question: string;
  options: string[];
  correctIndex: number;
  rightMoveSummary: string;
  explanation: string;
  questionGif: string;
  answerGif: string;
}

// Normalize GIF paths to Next.js public /gifs/... URLs
export const QUESTIONS: TheoryQuestion[] = (rawQuestions as TheoryQuestion[]).map((q) => ({
  ...q,
  questionGif: `/gifs/${q.id}_question.gif`,
  answerGif: `/gifs/${q.id}_answer.gif`,
}));

export const CHAPTER_GROUPS = [
  { key: 'all', label: 'All (45)', shortLabel: 'All (45)', match: () => true },
  { key: 'ch1', label: 'Ch 1 · Road Rules (12)', shortLabel: 'Ch 1 (12)', match: (q: TheoryQuestion) => q.chapter === 1 },
  { key: 'ch2', label: 'Ch 2 · City & Roundabouts (8)', shortLabel: 'Ch 2 (8)', match: (q: TheoryQuestion) => q.chapter === 2 },
  { key: 'ch3', label: 'Ch 3 · Motorways (7)', shortLabel: 'Ch 3 (7)', match: (q: TheoryQuestion) => q.chapter === 3 },
  { key: 'ch4', label: 'Ch 4 · Night & Weather (6)', shortLabel: 'Ch 4 (6)', match: (q: TheoryQuestion) => q.chapter === 4 },
  { key: 'ch58', label: 'Ch 5–8 · Safety & Signs (12)', shortLabel: 'Ch 5–8 (12)', match: (q: TheoryQuestion) => q.chapter >= 5 },
];
