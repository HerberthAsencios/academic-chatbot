import { Component, OnInit, OnDestroy } from '@angular/core';
import { ChatbotService } from '../../services/chatbot.service';
import { ProgressService } from '../../services/progress.service';
import { AuthService } from '../../services/auth.service';
import { ThemeService, Theme } from '../../services/theme.service';
import { MessagesService } from '../../services/messages.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-main',
  templateUrl: './main.component.html',
  styleUrls: ['./main.component.scss']
})
export class MainComponent implements OnInit, OnDestroy {
  currentUser: string = '';
  currentTheme: Theme = 'light';
  activeTab: 'chat' | 'quiz' = 'chat';
  sidebarOpen: boolean = true;
  showProgress: boolean = false;

  conversations: { id: string; title: string }[] = [];
  selectedConversationId: string = '';

  private subscriptions = new Subscription();

  constructor(
    private chatbotService: ChatbotService,
    private progressService: ProgressService,
    private authService: AuthService,
    private themeService: ThemeService,
    private messagesService: MessagesService
  ) {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.currentUser = user.username;
    }
  }

  ngOnInit(): void {
    const themeSub = this.themeService.theme$.subscribe(theme => {
      this.currentTheme = theme;
    });
    this.subscriptions.add(themeSub);

    const authSub = this.authService.currentUser$.subscribe(() => {
      this.selectedConversationId = '';
      this.chatbotService.setConversation('');
      this.conversations = [];
      this.loadConversations();
    });
    this.subscriptions.add(authSub);

    this.loadConversations();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadConversations(): void {
    this.messagesService.listConversations().subscribe(list => {
      this.conversations = list.map(c => ({ id: c.id, title: c.title }));
    });
  }

  selectConversation(id: string): void {
    this.selectedConversationId = id;
    this.chatbotService.setConversation(id);
    this.activeTab = 'chat';
    if (window.innerWidth < 768) {
      this.sidebarOpen = false;
    }
  }

  createNewConversation(): void {
    this.selectedConversationId = '';
    this.chatbotService.setConversation('');
    this.activeTab = 'chat';
  }

  async deleteConversation(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    const confirmDelete = window.confirm('¿Eliminar esta conversación?');
    if (!confirmDelete) return;
    try {
      await this.messagesService.deleteConversation(id);
      if (this.selectedConversationId === id) {
        this.selectedConversationId = '';
        this.chatbotService.setConversation('');
      }
      this.loadConversations();
    } catch (err) {
      console.error('Error deleting conversation:', err);
    }
  }

  onMessageSent(): void {
    this.loadConversations();
    this.chatbotService.getOrCreateConversationId().then(id => {
      if (id && !this.selectedConversationId) {
        this.selectedConversationId = id;
      }
    });
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  toggleProgress(): void {
    this.showProgress = !this.showProgress;
  }

  async startNewSession(): Promise<void> {
    this.chatbotService.resetChat();
    await this.progressService.resetProgress();
  }

  logout(): void {
    this.authService.logout();
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
