import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../../core/models';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles: UserRole[];
}

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatSidenavModule,
    MatListModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatBadgeModule,
    MatDividerModule,
  ],
  template: `
    <mat-sidenav-container class="sidenav-container">
      <!-- Sidebar -->
      <mat-sidenav #sidenav mode="side" [opened]="sidenavOpen()" class="sidenav">
        <div class="sidenav-header">
          <mat-icon class="brand-icon">local_shipping</mat-icon>
          <span class="brand-name">EnRutApp</span>
        </div>
        <mat-nav-list>
          @for (item of visibleNavItems(); track item.route) {
            <a mat-list-item [routerLink]="item.route" routerLinkActive="active-link">
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <!-- Contenido principal -->
      <mat-sidenav-content>
        <mat-toolbar color="primary" class="toolbar">
          <button mat-icon-button (click)="sidenavOpen.set(!sidenavOpen())">
            <mat-icon>menu</mat-icon>
          </button>
          <span class="toolbar-title">{{ pageTitle() }}</span>
          <span class="spacer"></span>

          <!-- Usuario -->
          <button mat-button [matMenuTriggerFor]="userMenu" class="user-btn">
            <mat-icon>account_circle</mat-icon>
            {{ authService.user()?.name }}
            <mat-icon>arrow_drop_down</mat-icon>
          </button>
          <mat-menu #userMenu="matMenu">
            <div class="user-info-menu">
              <p class="user-name">{{ authService.user()?.name }}</p>
              <p class="user-role">{{ getRoleLabel(authService.user()?.role) }}</p>
            </div>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon>
              Cerrar sesión
            </button>
          </mat-menu>
        </mat-toolbar>

        <div class="content">
          <ng-content></ng-content>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container { height: 100vh; }
    .sidenav {
      width: 260px;
      background: #1a237e;
      color: white;
    }
    .sidenav-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px 16px;
      background: rgba(0,0,0,0.2);
    }
    .brand-icon { color: #fff; font-size: 32px; }
    .brand-name { font-size: 1.4rem; font-weight: 700; color: #fff; }
    mat-nav-list a { color: rgba(255,255,255,0.85) !important; }
    mat-nav-list a:hover { background: rgba(255,255,255,0.1) !important; }
    .active-link { background: rgba(255,255,255,0.2) !important; color: #fff !important; font-weight: 500; }
    .toolbar { position: sticky; top: 0; z-index: 100; }
    .toolbar-title { font-size: 1.1rem; font-weight: 500; margin-left: 8px; }
    .spacer { flex: 1; }
    .user-btn { text-transform: none; }
    .content { min-height: calc(100vh - 64px); background: #f5f5f5; }
    .user-info-menu { padding: 12px 16px; }
    .user-name { font-weight: 600; }
    .user-role { color: #666; font-size: 0.8rem; }
  `],
})
export class NavComponent {
  authService = inject(AuthService);
  private router = inject(Router);

  sidenavOpen = signal(true);

  private navItems: NavItem[] = [
    { label: 'Panel de control', icon: 'dashboard', route: '/dashboard', roles: [UserRole.ADMIN] },
    { label: 'Conductores', icon: 'person', route: '/drivers', roles: [UserRole.ADMIN] },
    { label: 'Vehículos', icon: 'directions_car', route: '/vehicles', roles: [UserRole.ADMIN] },
    { label: 'Clientes', icon: 'business', route: '/clients', roles: [UserRole.ADMIN] },
    { label: 'Viajes', icon: 'map', route: '/trips', roles: [UserRole.ADMIN] },
    { label: 'Novedades', icon: 'warning', route: '/incidents', roles: [UserRole.ADMIN] },
    { label: 'Mis viajes', icon: 'local_shipping', route: '/my-trips', roles: [UserRole.DRIVER] },
    { label: 'Mis envíos', icon: 'inventory', route: '/my-shipments', roles: [UserRole.CLIENT] },
  ];

  visibleNavItems() {
    const role = this.authService.user()?.role;
    if (!role) return [];
    return this.navItems.filter((item) => item.roles.includes(role));
  }

  pageTitle(): string {
    const url = this.router.url;
    const found = this.navItems.find((i) => url.startsWith(i.route));
    return found?.label ?? 'EnRutApp';
  }

  getRoleLabel(role?: string): string {
    const labels: Record<string, string> = {
      superadmin: 'Super Administrador',
      admin: 'Administrador',
      driver: 'Conductor',
      client: 'Cliente',
    };
    return role ? (labels[role] ?? role) : '';
  }

  logout(): void {
    this.authService.logout();
  }
}
