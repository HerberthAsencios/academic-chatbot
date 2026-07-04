import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import firebase from 'firebase/compat/app';
import { AuthService } from './auth.service';
import { Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { Message, ExerciseType } from '../models/message';

export interface StoredMessage {
  id?: string;
  userId: string;
  conversationId: string;
  role: 'user' | 'ai';
  text: string;
  createdAt: any;
  exerciseType?: ExerciseType;
  corrections?: string[];
  suggestions?: string[];
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: any;
  updatedAt: any;
}

@Injectable({ providedIn: 'root' })
export class MessagesService {
  constructor(
    private afs: AngularFirestore,
    private authService: AuthService
  ) {}

  private getUserId(): string | null {
    const user = this.authService.getCurrentUser();
    return user ? user.id : null;
  }

  createConversation(): Observable<string> {
    const userId = this.getUserId();
    if (!userId) return of('');

    const ref = this.afs.collection('conversations').doc();
    const id = ref.ref.id;
    const payload = {
      id,
      userId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      title: 'Nueva conversación'
    };
    return of(ref.set(payload).then(() => id)).pipe(switchMap(p => (p instanceof Promise ? p : of(p as any))));
  }

  listConversations(): Observable<Conversation[]> {
    return this.authService.currentUser$.pipe(
      switchMap(user => {
        if (!user) return of([]);
        return this.afs
          .collection<Conversation>('conversations', ref =>
            // Evitar índice compuesto: solo filtramos por userId en servidor
            ref.where('userId', '==', user.id)
          )
          .valueChanges({ idField: 'id' })
          .pipe(
            map(list => {
              // Ordenar en cliente por updatedAt desc, con fallback a createdAt
              return (list || []).slice().sort((a: any, b: any) => {
                const aTime = (a.updatedAt?.toMillis?.() ?? a.updatedAt?.seconds ?? 0) || (a.createdAt?.toMillis?.() ?? a.createdAt?.seconds ?? 0) || 0;
                const bTime = (b.updatedAt?.toMillis?.() ?? b.updatedAt?.seconds ?? 0) || (b.createdAt?.toMillis?.() ?? b.createdAt?.seconds ?? 0) || 0;
                return bTime - aTime;
              }) as Conversation[];
            })
          ) as Observable<Conversation[]>;
      })
    );
  }

  addMessage(
    conversationId: string,
    role: 'user' | 'ai',
    text: string,
    exerciseType?: StoredMessage['exerciseType'],
    meta?: { corrections?: string[]; suggestions?: string[] }
  ): Promise<string> {
    const userId = this.getUserId();
    if (!userId) return Promise.reject(new Error('No authenticated user'));

    const docRef = this.afs.collection(`conversations/${conversationId}/messages`).doc();
    const id = docRef.ref.id;
    const message: StoredMessage = {
      id,
      userId,
      conversationId,
      role,
      text,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (exerciseType !== undefined) {
      (message as any).exerciseType = exerciseType;
    }
    if (meta?.corrections) {
      (message as any).corrections = meta.corrections;
    }
    if (meta?.suggestions) {
      (message as any).suggestions = meta.suggestions;
    }
    return docRef.set(message).then(async () => {
      // Always bump updatedAt. Only set title from the FIRST USER message.
      const convRef = this.afs.doc(`conversations/${conversationId}`).ref;
      const serverTs = firebase.firestore.FieldValue.serverTimestamp();

      if (role === 'user') {
        // Transaction to avoid race conditions on first title set
        await this.afs.firestore.runTransaction(async tx => {
          const snap = await tx.get(convRef);
          const data: any = snap.exists ? snap.data() : {};
          const hasCustomTitle = !!data?.title && data.title !== 'Nueva conversación';
          const updatePayload: any = { updatedAt: serverTs };
          if (!hasCustomTitle) {
            updatePayload.title = this.formatTitle(text) || 'Nueva conversación';
          }
          tx.set(convRef, updatePayload, { merge: true });
        });
      } else {
        // AI message: only update timestamp
        await convRef.set({ updatedAt: serverTs }, { merge: true });
      }

      return id;
    });
  }

  private formatTitle(text: string): string {
    if (!text) return '';
    // Normalizar espacios y saltos de línea
    const normalized = text.replace(/\s+/g, ' ').trim();
    // Extraer el primer enunciado (terminado en . ! ? … o fin de texto). Considera signos de apertura ¿ ¡.
    const match = normalized.match(/^([¿¡]?[\s\S]*?[\.\!\?…])(?:\s|$)/);
    let firstSentence = match ? match[1] : normalized;
    // Limitar longitud y agregar elipsis si es necesario
    const MAX = 60;
    if (firstSentence.length > MAX) {
      firstSentence = firstSentence.slice(0, MAX).trim() + '…';
    }
    // Capitalizar primera letra si aplica
    if (firstSentence.length > 0) {
      firstSentence = firstSentence.charAt(0).toUpperCase() + firstSentence.slice(1);
    }
    return firstSentence;
  }

  listMessages(conversationId: string): Observable<StoredMessage[]> {
    const userId = this.getUserId();
    if (!userId) return of([]);

    return this.afs
      .collection<StoredMessage>(`conversations/${conversationId}/messages`, ref => ref.orderBy('createdAt', 'asc'))
      .valueChanges({ idField: 'id' })
      .pipe(map(list => list || []));
  }

  async deleteConversation(conversationId: string): Promise<void> {
    // Delete all messages in subcollection, then delete conversation doc
    const messagesSnap = await this.afs
      .collection(`conversations/${conversationId}/messages`)
      .ref
      .get();

    const batch = this.afs.firestore.batch();
    messagesSnap.forEach(doc => batch.delete(doc.ref));
    batch.delete(this.afs.doc(`conversations/${conversationId}`).ref);
    await batch.commit();
  }
}


