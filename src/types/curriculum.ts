export interface SlideBullet {
  text: string;
  level: number;
}

export interface Slide {
  index: number; // 1-based, presentation order
  title: string | null;
  bullets: SlideBullet[];
  boldTerms: string[];
  notes: string | null;
}

export interface BaseQuestion {
  id: string; // stable hash of module + source text + type
  prompt: string;
  explanation: string;
  sourceSlide: number;
}

export type FlashcardQuestion = BaseQuestion & {
  type: 'flashcard';
  term: string;
  definition: string;
};

export type McqQuestion = BaseQuestion & {
  type: 'mcq';
  options: string[];
  answer: number;
};

export type FillBlankQuestion = BaseQuestion & {
  type: 'fill_blank';
  options: string[];
  answer: string;
};

export type TrueFalseQuestion = BaseQuestion & {
  type: 'true_false';
  answer: boolean;
};

export type MatchingQuestion = BaseQuestion & {
  type: 'matching';
  pairs: { term: string; definition: string }[];
};

export type OrderingQuestion = BaseQuestion & {
  type: 'ordering';
  items: string[]; // stored in correct order
};

export type Question =
  | FlashcardQuestion
  | McqQuestion
  | FillBlankQuestion
  | TrueFalseQuestion
  | MatchingQuestion
  | OrderingQuestion;

export type QuestionType = Question['type'];

export interface Course {
  id: string;
  code: string;
  name: string;
  createdAt: number;
  moduleIds: string[];
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  fileName: string;
  slideCount: number;
  order: number;
  lessonIds: string[];
  createdAt: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  slideRange: [number, number];
  kind: 'standard' | 'boss';
  order: number;
  questions: Question[];
}

export interface CourseBundle {
  course: Course;
  modules: Module[];
  lessons: Lesson[];
}
