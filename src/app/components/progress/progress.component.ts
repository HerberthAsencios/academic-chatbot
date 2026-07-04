import { Component, OnInit, OnDestroy } from '@angular/core';
import { ProgressService } from '../../services/progress.service';
import { Progress, ExerciseRecord, ErrorRecord, ExerciseStats } from '../../models/progress';
import { ExerciseType } from '../../models/message';
import { Subscription } from 'rxjs';

const ALL_EXERCISE_TYPES: ExerciseType[] = ['tildacion', 'mayusculas', 'uso_csz', 'puntuacion', 'redaccion', 'comprension'];

@Component({
  selector: 'app-progress',
  templateUrl: './progress.component.html',
  styleUrls: ['./progress.component.scss']
})
export class ProgressComponent implements OnInit, OnDestroy {
  progress: Progress = {
    analyzedTexts: 0,
    correctTexts: 0,
    improvement: 0,
    statsByType: {
      tildacion: { total: 0, correct: 0, averageScore: 0, improvement: 0 },
      mayusculas: { total: 0, correct: 0, averageScore: 0, improvement: 0 },
      uso_csz: { total: 0, correct: 0, averageScore: 0, improvement: 0 },
      puntuacion: { total: 0, correct: 0, averageScore: 0, improvement: 0 },
      redaccion: { total: 0, correct: 0, averageScore: 0, improvement: 0 },
      comprension: { total: 0, correct: 0, averageScore: 0, improvement: 0 }
    },
    exerciseHistory: [],
    commonErrors: []
  };

  allTypes = ALL_EXERCISE_TYPES;
  private subscription?: Subscription;
  showHistory = false;
  selectedType: 'all' | ExerciseType = 'all';

  constructor(private progressService: ProgressService) { }

  ngOnInit(): void {
    this.subscription = this.progressService.getProgress().subscribe(progress => {
      this.progress = progress;
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) this.subscription.unsubscribe();
  }

  async resetProgress(): Promise<void> {
    if (confirm('¿Estás seguro de que quieres resetear todo tu progreso? Esta acción no se puede deshacer.')) {
      await this.progressService.resetProgress();
    }
  }

  getRecentHistory(): ExerciseRecord[] {
    const history = this.progress.exerciseHistory || [];
    if (this.selectedType === 'all') return history.slice(-10).reverse();
    return history.filter(ex => ex.type === this.selectedType).slice(-10).reverse();
  }

  getTypeLabel(type: string): string {
    const labels: { [key: string]: string } = {
      'tildacion': 'Tildación',
      'mayusculas': 'Mayúsculas',
      'uso_csz': 'C, S, Z',
      'puntuacion': 'Puntuación',
      'redaccion': 'Redacción',
      'comprension': 'Comprensión'
    };
    return labels[type] || type;
  }

  getStatsByType(type: string): ExerciseStats {
    if (!this.progress.statsByType) {
      return { total: 0, correct: 0, averageScore: 0, improvement: 0 };
    }
    const typedType = type as ExerciseType;
    return (this.progress.statsByType as any)[typedType] || { total: 0, correct: 0, averageScore: 0, improvement: 0 };
  }

  formatDate(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getScoreColor(score: number): string {
    if (score >= 80) return 'green';
    if (score >= 60) return 'yellow';
    return 'red';
  }
}
