import { Component, OnInit, OnChanges, SimpleChanges, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewChecked, OnDestroy } from '@angular/core';
import { ChatbotService } from '../../services/chatbot.service';
import { ProgressService } from '../../services/progress.service';
import { Message } from '../../models/message';
import { MessagesService, StoredMessage } from '../../services/messages.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss']
})
export class ChatComponent implements OnInit, OnChanges, AfterViewChecked, OnDestroy {
  @Input() conversationId: string = '';
  @Output() messageSent = new EventEmitter<void>();

  messages: Message[] = [];
  inputText: string = '';
  isLoading: boolean = false;
  private shouldScrollToBottom: boolean = false;

  private messagesSub?: Subscription;

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  constructor(
    private chatbotService: ChatbotService,
    private progressService: ProgressService,
    private messagesService: MessagesService
  ) { }

  ngOnInit(): void { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['conversationId']) {
      this.messages = [];
      this.messagesSub?.unsubscribe();
      this.loadMessages();
    }
  }

  ngOnDestroy(): void {
    this.messagesSub?.unsubscribe();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  private loadMessages(): void {
    if (!this.conversationId) return;
    this.messagesSub = this.messagesService.listMessages(this.conversationId).subscribe(list => {
      this.messages = list.map(m => this.fromStoredMessage(m));
      this.shouldScrollToBottom = true;
    });
  }

  private fromStoredMessage(m: StoredMessage): Message {
    const createdAt = (m as any).createdAt;
    const ts = createdAt?.toDate ? createdAt.toDate() : new Date(createdAt);
    return {
      id: m.id || '',
      text: m.text,
      isUser: m.role === 'user',
      timestamp: ts,
      corrections: m.corrections || undefined,
      suggestions: m.suggestions || undefined,
      exerciseType: m.exerciseType || undefined
    };
  }

  async sendMessage(): Promise<void> {
    if (!this.inputText.trim() || this.isLoading) return;

    const text = this.inputText.trim();
    this.inputText = '';
    this.isLoading = true;

    if (!this.conversationId) {
      const newId = await this.chatbotService.startNewConversation();
      this.conversationId = newId;
      this.messageSent.emit();
    }

    this.shouldScrollToBottom = true;
    this.chatbotService.sendMessage(text).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.loadMessages();
        this.messageSent.emit();

        const hasCorrections = response.corrections && response.corrections.length > 0;
        const exerciseType = response.exerciseType || 'tildacion' as const;
        const errorCount = response.corrections?.length || 0;
        const suggestionCount = response.suggestions?.length || 0;
        const corrections = response.corrections || [];

        this.progressService.updateProgress(
          !hasCorrections,
          exerciseType,
          errorCount,
          suggestionCount,
          corrections
        );
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.shiftKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.sendMessage();
    }
  }

  formatMessage(text: string): string {
    return text.replace(/\n/g, '<br>');
  }

  formatTime(timestamp: Date): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) { }
  }
}
