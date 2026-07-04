import { Component, OnInit } from '@angular/core';
import { QuizService } from '../../services/quiz.service';
import { QuizQuestion, QuizBlock, QuizResult, QuizAttempt } from '../../models/quiz';

type QuizState = 'menu' | 'playing' | 'review' | 'results';
type QuizMode = 'test' | 'practice' | 'block';

@Component({
  selector: 'app-quiz',
  templateUrl: './quiz.component.html',
  styleUrls: ['./quiz.component.scss']
})
export class QuizComponent implements OnInit {
  state: QuizState = 'menu';
  mode: QuizMode = 'test';

  allBlocks: QuizBlock[] = [];
  selectedBlock: QuizBlock = 'tildacion';

  questions: QuizQuestion[] = [];
  currentIndex = 0;
  selectedOption: number | null = null;
  answered = false;
  lastAnswerCorrect = false;
  lastExplanation = '';

  attempts: QuizAttempt[] = [];
  result: QuizResult | null = null;

  constructor(private quizService: QuizService) {}

  ngOnInit(): void {
    this.allBlocks = this.quizService.getAllBlocks();
  }

  getBlockLabel(block: QuizBlock): string {
    return this.quizService.getBlockLabel(block);
  }

  get testQuestionCount(): number {
    return this.quizService.getTestQuestions().length;
  }

  get practiceQuestionCount(): number {
    return this.quizService.getPracticeQuestions().length;
  }

  getBlockQuestionCount(block: QuizBlock): number {
    return this.quizService.getQuestionsByBlock(block).length;
  }

  startTest(): void {
    this.mode = 'test';
    this.questions = this.quizService.getTestQuestions();
    this.beginQuiz();
  }

  startPractice(): void {
    this.mode = 'practice';
    this.questions = this.quizService.getPracticeQuestions();
    this.beginQuiz();
  }

  startBlock(block: QuizBlock): void {
    this.mode = 'block';
    this.selectedBlock = block;
    this.questions = this.quizService.getQuestionsByBlock(block);
    this.beginQuiz();
  }

  private beginQuiz(): void {
    this.currentIndex = 0;
    this.attempts = [];
    this.selectedOption = null;
    this.answered = false;
    this.state = 'playing';
  }

  get currentQuestion(): QuizQuestion | null {
    return this.questions[this.currentIndex] || null;
  }

  get progressPercent(): number {
    if (this.questions.length === 0) return 0;
    return Math.round(((this.currentIndex) / this.questions.length) * 100);
  }

  get modeLabel(): string {
    if (this.mode === 'test') return 'Pre-Test Oficial';
    if (this.mode === 'practice') return 'Práctica Adicional';
    return `Bloque: ${this.getBlockLabel(this.selectedBlock)}`;
  }

  selectOption(index: number): void {
    if (this.answered) return;
    this.selectedOption = index;
  }

  confirmAnswer(): void {
    if (this.selectedOption === null || !this.currentQuestion) return;
    const result = this.quizService.checkAnswer(this.currentQuestion.id, this.selectedOption);
    this.lastAnswerCorrect = result.isCorrect;
    this.lastExplanation = result.explanation;
    this.answered = true;

    this.attempts.push({
      questionId: this.currentQuestion.id,
      selectedIndex: this.selectedOption,
      isCorrect: result.isCorrect
    });
  }

  nextQuestion(): void {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this.selectedOption = null;
      this.answered = false;
      this.lastExplanation = '';
    } else {
      this.showResults();
    }
  }

  showResults(): void {
    this.result = this.quizService.evaluateQuiz(this.attempts);
    this.state = 'results';
  }

  reviewAnswers(): void {
    this.currentIndex = 0;
    this.state = 'review';
  }

  nextReview(): void {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
    }
  }

  prevReview(): void {
    if (this.currentIndex > 0) {
      this.currentIndex--;
    }
  }

  getReviewAttempt(): QuizAttempt | undefined {
    const q = this.questions[this.currentIndex];
    return this.attempts.find(a => a.questionId === q?.id);
  }

  backToMenu(): void {
    this.state = 'menu';
    this.result = null;
    this.attempts = [];
    this.questions = [];
    this.currentIndex = 0;
  }

  getScoreClass(): string {
    if (!this.result) return '';
    if (this.result.score >= 80) return 'score-excellent';
    if (this.result.score >= 60) return 'score-good';
    if (this.result.score >= 40) return 'score-regular';
    return 'score-low';
  }

  getScoreMessage(): string {
    if (!this.result) return '';
    if (this.result.score >= 90) return '¡Excelente! Dominas este tema.';
    if (this.result.score >= 80) return '¡Muy bien! Solo unos detalles por pulir.';
    if (this.result.score >= 60) return 'Buen trabajo, pero hay áreas que puedes mejorar.';
    if (this.result.score >= 40) return 'Necesitas repasar algunos temas. ¡No te rindas!';
    return 'Te recomendamos repasar las reglas y volver a intentarlo.';
  }
}
