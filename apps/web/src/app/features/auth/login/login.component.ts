import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-container">
      <mat-card class="login-card">
        <mat-card-header>
          <div class="logo-section">
            <mat-icon class="logo-icon">local_shipping</mat-icon>
            <h1>EnRutApp</h1>
            <p>Gestión de Transporte de Carga</p>
          </div>
        </mat-card-header>

        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Correo electrónico</mat-label>
              <input matInput type="email" formControlName="email"
                     placeholder="usuario@empresa.com" autocomplete="email" />
              <mat-icon matSuffix>email</mat-icon>
              @if (loginForm.get('email')?.hasError('required') && loginForm.get('email')?.touched) {
                <mat-error>El correo es requerido.</mat-error>
              }
              @if (loginForm.get('email')?.hasError('email')) {
                <mat-error>Ingrese un correo válido.</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Contraseña</mat-label>
              <input matInput [type]="showPassword() ? 'text' : 'password'"
                     formControlName="password" autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button"
                      (click)="showPassword.set(!showPassword())">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (loginForm.get('password')?.hasError('required') && loginForm.get('password')?.touched) {
                <mat-error>La contraseña es requerida.</mat-error>
              }
            </mat-form-field>

            @if (errorMessage()) {
              <div class="error-message">
                <mat-icon>error_outline</mat-icon>
                {{ errorMessage() }}
              </div>
            }

            <button mat-raised-button color="primary" type="submit"
                    class="full-width submit-btn"
                    [disabled]="loginForm.invalid || isLoading()">
              @if (isLoading()) {
                <mat-spinner diameter="20" />
              } @else {
                Iniciar sesión
              }
            </button>
          </form>
        </mat-card-content>

        <mat-card-actions>
          <p class="version-info">SENA ADSO — Ficha 3232476 · Duitama, Boyacá</p>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .login-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #1a237e 0%, #0d47a1 50%, #1565c0 100%);
    }
    .login-card {
      width: 100%;
      max-width: 420px;
      margin: 16px;
      border-radius: 12px !important;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3) !important;
    }
    .logo-section {
      text-align: center;
      width: 100%;
      padding: 16px 0;
    }
    .logo-icon {
      font-size: 48px;
      height: 48px;
      width: 48px;
      color: #1565c0;
    }
    h1 {
      font-size: 2rem;
      font-weight: 700;
      color: #1a237e;
      margin: 8px 0 4px;
    }
    p {
      color: #666;
      font-size: 0.9rem;
    }
    .full-width { width: 100%; }
    .submit-btn {
      height: 48px;
      font-size: 1rem;
      margin-top: 8px;
    }
    .error-message {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #c62828;
      background: #ffebee;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 12px;
      font-size: 0.875rem;
    }
    .version-info {
      text-align: center;
      width: 100%;
      color: #aaa;
      font-size: 0.75rem;
    }
    mat-card-header { justify-content: center; }
    mat-card-content { padding: 0 16px; }
    mat-spinner { margin: 0 auto; }
  `],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal('');

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.loginForm.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set('');

    const { email, password } = this.loginForm.value;
    this.authService.login({ email: email!, password: password! }).subscribe({
      next: () => {
        const url = this.authService.getRedirectUrlByRole();
        this.router.navigate([url]);
      },
      error: (err) => {
        this.isLoading.set(false);
        const msg =
          err?.error?.message ||
          err?.error?.data?.message ||
          (err?.status === 0 ? 'No se pudo conectar con el servidor. Verifique que el backend esté corriendo.' :
          err?.status === 500 ? 'Error interno del servidor. Revise los logs del backend.' :
          'Error al iniciar sesión. Verifique sus credenciales.');
        this.errorMessage.set(msg);
      },
    });
  }
}
