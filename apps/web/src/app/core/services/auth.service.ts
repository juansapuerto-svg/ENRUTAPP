import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, UserRole, LoginRequest, LoginResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private _user = signal<User | null>(this.loadUserFromStorage());
  private _token = signal<string | null>(localStorage.getItem('token'));

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._user()?.role === UserRole.ADMIN);
  readonly isDriver = computed(() => this._user()?.role === UserRole.DRIVER);
  readonly isClient = computed(() => this._user()?.role === UserRole.CLIENT);
  readonly isSuperadmin = computed(() => this._user()?.role === UserRole.SUPERADMIN);

  private loadUserFromStorage(): User | null {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap((response) => {
          const { accessToken, user } = response.data;
          localStorage.setItem('token', accessToken);
          localStorage.setItem('user', JSON.stringify(user));
          this._token.set(accessToken);
          this._user.set(user);
        }),
      );
  }

  logout(): void {
    this.http
      .post(`${environment.apiUrl}/auth/logout`, {})
      .subscribe({ error: () => {} });
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/auth/login']);
  }

  forgotPassword(email: string): Observable<{ data: { message: string } }> {
    return this.http.post<{ data: { message: string } }>(
      `${environment.apiUrl}/auth/forgot-password`,
      { email },
    );
  }

  resetPassword(token: string, newPassword: string): Observable<{ data: { message: string } }> {
    return this.http.post<{ data: { message: string } }>(
      `${environment.apiUrl}/auth/reset-password`,
      { token, newPassword },
    );
  }

  getRedirectUrlByRole(): string {
    const role = this._user()?.role;
    switch (role) {
      case UserRole.SUPERADMIN: return '/superadmin/companies';
      case UserRole.ADMIN:      return '/dashboard';
      case UserRole.DRIVER:     return '/my-trips';
      case UserRole.CLIENT:     return '/my-shipments';
      default:                  return '/auth/login';
    }
  }
}
