export type QuizBlock = 'tildacion' | 'mayusculas' | 'uso_csz' | 'puntuacion';

export interface QuizQuestion {
  id: number;
  block: QuizBlock;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttempt {
  questionId: number;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface QuizResult {
  totalQuestions: number;
  correctAnswers: number;
  score: number;
  byBlock: {
    block: QuizBlock;
    total: number;
    correct: number;
  }[];
  attempts: QuizAttempt[];
  date: Date;
}
