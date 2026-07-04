import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  email: string = '';
  password: string = '';
  isLoading: boolean = false;
  error: string = '';
  isRegisterMode: boolean = false;
  private subscriptions = new Subscription();

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // If already logged in, redirect to home
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/home']);
    }
  }

  ngOnDestroy(): void {
    // Clean up subscriptions to prevent memory leaks
    this.subscriptions.unsubscribe();
  }

  login(): void {
    // Prevent duplicate submissions
    if (this.isLoading) {
      return;
    }

    // Clear previous errors
    this.error = '';

    // Validate inputs
    if (!this.validateForm()) {
      return;
    }

    this.isLoading = true;

    const authSubscription = this.authService.login(this.email.trim(), this.password).subscribe({
      next: (success) => {
        this.isLoading = false;
        if (success) {
          this.router.navigate(['/home']);
        } else {
          this.error = 'Email o contraseña incorrectos';
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Auth error:', error);
        this.error = 'Error al iniciar sesión. Por favor intente nuevamente.';
      }
    });

    this.subscriptions.add(authSubscription);
  }

  register(): void {
    // Prevent duplicate submissions
    if (this.isLoading) {
      return;
    }

    // Clear previous errors
    this.error = '';

    // Validate inputs
    if (!this.validateForm()) {
      return;
    }

    this.isLoading = true;

    // Extract username from email for now
    const username = this.email.split('@')[0];

    const registerSubscription = this.authService.register(this.email.trim(), this.password, username).subscribe({
      next: (success) => {
        this.isLoading = false;
        if (success) {
          this.router.navigate(['/home']);
        } else {
          this.error = 'Error al registrarse. Intente con otro email.';
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Register error:', error);
        
        if (error.code === 'auth/email-already-in-use') {
          this.error = 'Este email ya está registrado';
        } else if (error.code === 'auth/weak-password') {
          this.error = 'La contraseña es muy débil';
        } else {
          this.error = 'Error al registrarse. Por favor intente nuevamente.';
        }
      }
    });

    this.subscriptions.add(registerSubscription);
  }

  toggleMode(): void {
    this.isRegisterMode = !this.isRegisterMode;
    this.error = '';
  }

  private validateForm(): boolean {
    if (!this.email.trim()) {
      this.error = 'Por favor ingrese su email';
      return false;
    }

    if (!this.isValidEmail(this.email)) {
      this.error = 'Por favor ingrese un email válido';
      return false;
    }

    if (!this.password) {
      this.error = 'Por favor ingrese su contraseña';
      return false;
    }

    if (this.password.length < 6) {
      this.error = 'La contraseña debe tener al menos 6 caracteres';
      return false;
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  onEnterKey(event: any): void {
    if (event?.key === 'Enter' && !this.isLoading) {
      event.preventDefault();
      this.login();
    }
  }
}

