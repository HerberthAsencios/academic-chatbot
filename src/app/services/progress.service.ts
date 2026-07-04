import { Injectable } from '@angular/core';
import { Progress, ExerciseRecord, ExerciseStats, ErrorRecord } from '../models/progress';
import { ExerciseType } from '../models/message';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { firstValueFrom } from 'rxjs';
import firebase from 'firebase/compat/app';

const ALL_TYPES: ExerciseType[] = ['tildacion', 'mayusculas', 'uso_csz', 'puntuacion', 'redaccion', 'comprension'];

function emptyStats(): ExerciseStats {
  return { total: 0, correct: 0, averageScore: 0, improvement: 0 };
}

function emptyStatsByType(): Progress['statsByType'] {
  return {
    tildacion: emptyStats(),
    mayusculas: emptyStats(),
    uso_csz: emptyStats(),
    puntuacion: emptyStats(),
    redaccion: emptyStats(),
    comprension: emptyStats()
  };
}

@Injectable({
  providedIn: 'root'
})
export class ProgressService {
  private progressSubject = new BehaviorSubject<Progress>({
    analyzedTexts: 0,
    correctTexts: 0,
    improvement: 0,
    statsByType: emptyStatsByType(),
    exerciseHistory: [],
    commonErrors: []
  });

  constructor(
    private afStore: AngularFirestore,
    private afAuth: AngularFireAuth
  ) {
    this.afAuth.authState.subscribe(user => {
      if (user) {
        this.loadProgress(user.uid);
      } else {
        this.progressSubject.next({
          analyzedTexts: 0,
          correctTexts: 0,
          improvement: 0,
          statsByType: emptyStatsByType(),
          exerciseHistory: [],
          commonErrors: []
        });
      }
    });
  }

  getProgress(): Observable<Progress> {
    return this.progressSubject.asObservable();
  }

  private async loadProgress(userId: string): Promise<void> {
    try {
      const progressDoc = await firstValueFrom(
        this.afStore.collection('progress').doc(userId).valueChanges().pipe(
          map((data: any) => {
            if (!data) return null;

            const rawStats = data.statsByType || {};
            const statsByType = emptyStatsByType();
            for (const t of ALL_TYPES) {
              if (rawStats[t]) statsByType![t] = rawStats[t];
            }
            if (rawStats['ortografia'] && !rawStats['tildacion']) {
              statsByType!.tildacion = rawStats['ortografia'];
            }

            const progress: Progress = {
              userId,
              analyzedTexts: data.analyzedTexts || 0,
              correctTexts: data.correctTexts || 0,
              improvement: data.improvement || 0,
              lastExercise: data.lastExercise ? {
                type: data.lastExercise.type,
                score: data.lastExercise.score,
                date: data.lastExercise.date?.toDate() || new Date()
              } : undefined,
              exerciseHistory: (data.exerciseHistory || []).map((ex: any) => ({
                id: ex.id,
                type: ex.type,
                score: ex.score,
                date: ex.date?.toDate() || new Date(),
                text: ex.text,
                errorCount: ex.errorCount,
                suggestionCount: ex.suggestionCount
              })),
              statsByType,
              commonErrors: (data.commonErrors || []).map((err: any) => ({
                errorType: err.errorType,
                count: err.count,
                lastOccurrence: err.lastOccurrence?.toDate() || new Date(),
                examples: err.examples
              })),
              lastUpdated: data.lastUpdated?.toDate() || new Date()
            };
            return progress;
          }),
          catchError(error => {
            console.error('Error loading progress:', error);
            return of(null);
          })
        )
      );

      if (progressDoc) {
        this.progressSubject.next(progressDoc);
      } else {
        await this.initializeProgress(userId);
      }
    } catch (error) {
      console.error('Error loading progress:', error);
    }
  }

  private async initializeProgress(userId: string): Promise<void> {
    const initialProgress: Progress = {
      userId,
      analyzedTexts: 0,
      correctTexts: 0,
      improvement: 0,
      statsByType: emptyStatsByType(),
      exerciseHistory: [],
      commonErrors: [],
      lastUpdated: new Date()
    };

    try {
      await this.afStore.collection('progress').doc(userId).set(initialProgress);
      this.progressSubject.next(initialProgress);
    } catch (error) {
      console.error('Error initializing progress:', error);
    }
  }

  async updateProgress(
    isCorrect: boolean,
    exerciseType: ExerciseType,
    errorCount: number = 0,
    suggestionCount: number = 0,
    corrections: string[] = []
  ): Promise<void> {
    const user = await firstValueFrom(this.afAuth.user);
    if (!user) return;

    const userId = user.uid;
    const currentProgress = this.progressSubject.value;

    // Graduated scoring: first errors cost more, later errors cost less
    let score: number;
    if (errorCount === 0) {
      score = 100;
    } else if (errorCount <= 2) {
      score = Math.max(0, 100 - (errorCount * 15));
    } else if (errorCount <= 5) {
      score = Math.max(0, 70 - ((errorCount - 2) * 10));
    } else {
      score = Math.max(0, 40 - ((errorCount - 5) * 5));
    }

    const newProgress: Progress = {
      ...currentProgress,
      userId,
      analyzedTexts: (currentProgress.analyzedTexts || 0) + 1,
      correctTexts: isCorrect ? (currentProgress.correctTexts || 0) + 1 : (currentProgress.correctTexts || 0),
      improvement: Math.round(((currentProgress.correctTexts || 0) + (isCorrect ? 1 : 0)) / ((currentProgress.analyzedTexts || 0) + 1) * 100),
      lastExercise: { type: exerciseType, score, date: new Date() },
      lastUpdated: new Date()
    };

    const newRecord: ExerciseRecord = {
      type: exerciseType,
      score,
      date: new Date(),
      errorCount,
      suggestionCount
    };
    newProgress.exerciseHistory = [...(currentProgress.exerciseHistory || []), newRecord].slice(-50);

    const currentStats = currentProgress.statsByType ?? emptyStatsByType()!;
    const typeStats = currentStats![exerciseType] || emptyStats();
    const newTypeStats: ExerciseStats = {
      total: typeStats.total + 1,
      correct: isCorrect ? typeStats.correct + 1 : typeStats.correct,
      averageScore: Math.round(((typeStats.averageScore * typeStats.total) + score) / (typeStats.total + 1)),
      improvement: Math.round(((typeStats.correct + (isCorrect ? 1 : 0)) / (typeStats.total + 1)) * 100)
    };
    newProgress.statsByType = { ...currentStats!, [exerciseType]: newTypeStats } as Progress['statsByType'];

    if (corrections.length > 0) {
      const updatedErrors = [...(currentProgress.commonErrors || [])];
      corrections.forEach(correction => {
        const errorType = this.extractErrorType(correction);
        const existing = updatedErrors.find(e => e.errorType === errorType);
        if (existing) {
          existing.count += 1;
          existing.lastOccurrence = new Date();
          if (!existing.examples) existing.examples = [];
          if (existing.examples.length < 3) existing.examples.push(correction.substring(0, 100));
        } else {
          updatedErrors.push({
            errorType,
            count: 1,
            lastOccurrence: new Date(),
            examples: [correction.substring(0, 100)]
          });
        }
      });
      newProgress.commonErrors = updatedErrors.sort((a, b) => b.count - a.count).slice(0, 10);
    }

    try {
      const firebaseData: any = {
        userId,
        analyzedTexts: newProgress.analyzedTexts,
        correctTexts: newProgress.correctTexts,
        improvement: newProgress.improvement,
        statsByType: newProgress.statsByType,
        exerciseHistory: newProgress.exerciseHistory?.map(ex => ({
          ...ex,
          date: firebase.firestore.Timestamp.fromDate(ex.date)
        })),
        commonErrors: newProgress.commonErrors?.map(err => ({
          ...err,
          lastOccurrence: firebase.firestore.Timestamp.fromDate(err.lastOccurrence)
        })),
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
      };

      if (newProgress.lastExercise) {
        firebaseData.lastExercise = {
          ...newProgress.lastExercise,
          date: firebase.firestore.Timestamp.fromDate(newProgress.lastExercise.date)
        };
      }

      await this.afStore.collection('progress').doc(userId).set(firebaseData, { merge: true });
      this.progressSubject.next(newProgress);
    } catch (error) {
      console.error('Error updating progress:', error);
      this.progressSubject.next(newProgress);
    }
  }

  private extractErrorType(correction: string): string {
    const lower = correction.toLowerCase();
    if (lower.includes('tilde') || lower.includes('acento') || lower.includes('acentuación') || lower.includes('esdrújula') || lower.includes('aguda')) return 'Tildación';
    if (lower.includes('mayúscula') || lower.includes('minúscula') || lower.includes('nombre propio')) return 'Mayúsculas';
    if (lower.includes('c/s/z') || lower.includes('se escribe con c') || lower.includes('se escribe con z') || lower.includes('se escribe con s')) return 'Uso de C, S, Z';
    if (lower.includes('puntuación') || lower.includes('coma') || lower.includes('punto') || lower.includes('signo de apertura')) return 'Puntuación';
    if (lower.includes('ortografía') || lower.includes('ortográfico')) return 'Ortografía';
    if (lower.includes('gramática') || lower.includes('gramatical') || lower.includes('concordancia')) return 'Gramática';
    if (lower.includes('género') || lower.includes('número')) return 'Género/Número';
    if (lower.includes('verbo')) return 'Verbos';
    return 'Otros';
  }

  async resetProgress(): Promise<void> {
    const user = await firstValueFrom(this.afAuth.user);
    if (!user) return;

    const userId = user.uid;
    const initialProgress: Progress = {
      userId,
      analyzedTexts: 0,
      correctTexts: 0,
      improvement: 0,
      statsByType: emptyStatsByType(),
      exerciseHistory: [],
      commonErrors: [],
      lastUpdated: new Date()
    };

    try {
      await this.afStore.collection('progress').doc(userId).set({
        ...initialProgress,
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
      });
      this.progressSubject.next(initialProgress);
    } catch (error) {
      console.error('Error resetting progress:', error);
    }
  }
}
