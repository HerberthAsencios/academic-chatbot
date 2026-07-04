import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, from, of, switchMap } from 'rxjs';
import { map, catchError, tap, delay } from 'rxjs/operators';

// Firebase imports
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';

import { User } from '../models/user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<User | null> = new BehaviorSubject<User | null>(null);
  public currentUser$: Observable<User | null> = this.currentUserSubject.asObservable();

  constructor(
    private router: Router,
    private afAuth: AngularFireAuth,
    private afStore: AngularFirestore
  ) {
    // Listen to authentication state changes
    this.afAuth.authState.subscribe(user => {
      if (user) {
        this.loadUserFromFirebase(user.uid);
      } else {
        this.currentUserSubject.next(null);
      }
    });
  }

  // Register new user
  register(email: string, password: string, username: string): Observable<boolean> {
    return from(
      this.afAuth.createUserWithEmailAndPassword(email, password)
    ).pipe(
      tap((userCredential) => {
        // Create user document in Firestore
        if (userCredential.user) {
          this.afStore.collection('users').doc(userCredential.user.uid).set({
            username: username,
            email: email,
            createdAt: new Date(),
            theme: 'light'
          }).then(() => {
            console.log('User document created successfully');
          }).catch(error => {
            console.error('Error creating user doc:', error);
          });
        }
      }),
      delay(500), // Small delay to ensure document is created
      map(userCredential => {
        return !!userCredential.user;
      }),
      catchError(error => {
        console.error('Register error:', error);
        return of(false);
      })
    );
  }

  // Login with Firebase
  login(email: string, password: string): Observable<boolean> {
    return from(
      this.afAuth.signInWithEmailAndPassword(email, password)
    ).pipe(
      map(userCredential => {
        return !!userCredential.user;
      }),
      catchError(error => {
        console.error('Login error:', error);
        return of(false);
      })
    );
  }

  // Logout
  logout(): void {
    this.afAuth.signOut().then(() => {
      this.currentUserSubject.next(null);
      this.router.navigate(['/login']);
    }).catch(error => {
      console.error('Logout error:', error);
    });
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  // Get current user
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Load user data from Firestore
  private loadUserFromFirebase(uid: string): void {
    this.afStore.collection('users').doc(uid).valueChanges().pipe(
      map((userData: any) => {
        if (userData) {
          return {
            id: uid,
            username: userData.username || '',
            email: userData.email || ''
          } as User;
        }
        return null;
      }),
      catchError(error => {
        console.error('Error loading user:', error);
        return of(null);
      })
    ).subscribe(user => {
      this.currentUserSubject.next(user);
    });
  }

  // Update user theme
  updateUserTheme(theme: 'light' | 'dark'): void {
    this.afAuth.user.subscribe(user => {
      if (user) {
        this.afStore.collection('users').doc(user.uid).update({
          theme: theme
        }).catch(error => console.error('Error updating theme:', error));
      }
    });
  }
}

