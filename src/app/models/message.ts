export type ExerciseType =
  | 'tildacion'
  | 'mayusculas'
  | 'uso_csz'
  | 'puntuacion'
  | 'redaccion'
  | 'comprension';

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  corrections?: string[];
  suggestions?: string[];
  exerciseType?: ExerciseType;
}
