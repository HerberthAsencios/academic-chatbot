import { ExerciseType } from './message';

export interface Progress {
  userId?: string;
  analyzedTexts: number;
  correctTexts: number;
  improvement: number;
  lastExercise?: {
    type: ExerciseType;
    score: number;
    date: Date;
  };
  exerciseHistory?: ExerciseRecord[];
  statsByType?: {
    tildacion: ExerciseStats;
    mayusculas: ExerciseStats;
    uso_csz: ExerciseStats;
    puntuacion: ExerciseStats;
    redaccion: ExerciseStats;
    comprension: ExerciseStats;
  };
  commonErrors?: ErrorRecord[];
  lastUpdated?: Date;
}

export interface ExerciseRecord {
  id?: string;
  type: ExerciseType;
  score: number;
  date: Date;
  text?: string;
  errorCount?: number;
  suggestionCount?: number;
}

export interface ExerciseStats {
  total: number;
  correct: number;
  averageScore: number;
  improvement: number;
}

export interface ErrorRecord {
  errorType: string;
  count: number;
  lastOccurrence: Date;
  examples?: string[];
}
