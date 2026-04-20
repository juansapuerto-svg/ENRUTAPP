import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { TripsService } from '../../core/services/trips.service';
import { DriversService } from '../../core/services/drivers.service';
import { VehiclesService } from '../../core/services/vehicles.service';
import { ClientsService } from '../../core/services/clients.service';
import { Trip, TripStatus, TripStatusLabels, TripStatusColors } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatProgressBarModule,
    NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <h1>Panel de Control</h1>
        </div>

        @if (isLoading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }

        <!-- Métricas principales -->
        <div class="metrics-grid">
          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric">
                <mat-icon class="metric-icon drivers">person</mat-icon>
                <div>
                  <p class="metric-value">{{ driversCount() }}</p>
                  <p class="metric-label">Conductores</p>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric">
                <mat-icon class="metric-icon vehicles">directions_car</mat-icon>
                <div>
                  <p class="metric-value">{{ vehiclesCount() }}</p>
                  <p class="metric-label">Vehículos</p>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric">
                <mat-icon class="metric-icon clients">business</mat-icon>
                <div>
                  <p class="metric-value">{{ clientsCount() }}</p>
                  <p class="metric-label">Clientes</p>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric">
                <mat-icon class="metric-icon trips">map</mat-icon>
                <div>
                  <p class="metric-value">{{ tripsOnRoute() }}</p>
                  <p class="metric-label">Viajes en ruta</p>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Viajes recientes -->
        <mat-card class="recent-trips-card">
          <mat-card-header>
            <mat-card-title>Viajes recientes</mat-card-title>
            <span class="spacer"></span>
            <a mat-button color="primary" routerLink="/trips">Ver todos</a>
          </mat-card-header>
          <mat-card-content>
            @if (recentTrips().length === 0) {
              <div class="empty-state">
                <mat-icon>map</mat-icon>
                <p>No hay viajes registrados aún.</p>
                <a mat-raised-button color="primary" routerLink="/trips">Crear primer viaje</a>
              </div>
            } @else {
              <div class="trips-list">
                @for (trip of recentTrips(); track trip.id) {
                  <div class="trip-item">
                    <mat-icon>local_shipping</mat-icon>
                    <div class="trip-info">
                      <p class="trip-route">{{ trip.origin }} → {{ trip.destination }}</p>
                      <p class="trip-date">{{ trip.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</p>
                    </div>
                    <span class="status-chip" [ngClass]="trip.status">
                      {{ getTripStatusLabel(trip.status) }}
                    </span>
                    @if (trip.status === 'on_route') {
                      <a mat-icon-button [routerLink]="['/tracking', trip.id]" title="Ver en mapa">
                        <mat-icon>my_location</mat-icon>
                      </a>
                    }
                  </div>
                }
              </div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </app-nav>
  `,
  styles: [`
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .metric-card { border-radius: 12px !important; }
    .metric {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px;
    }
    .metric-icon {
      font-size: 40px;
      height: 40px;
      width: 40px;
      border-radius: 10px;
      padding: 8px;
      &.drivers  { background: #e3f2fd; color: #1565c0; }
      &.vehicles { background: #e8f5e9; color: #2e7d32; }
      &.clients  { background: #fce4ec; color: #c2185b; }
      &.trips    { background: #fff3e0; color: #e65100; }
    }
    .metric-value { font-size: 2rem; font-weight: 700; margin: 0; line-height: 1; }
    .metric-label { color: #666; font-size: 0.875rem; margin: 4px 0 0; }
    .recent-trips-card mat-card-header { display: flex; align-items: center; }
    .spacer { flex: 1; }
    .trips-list { display: flex; flex-direction: column; gap: 8px; }
    .trip-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      border-radius: 8px;
      background: #fafafa;
      border: 1px solid #e0e0e0;
    }
    .trip-info { flex: 1; }
    .trip-route { font-weight: 500; margin: 0; }
    .trip-date { color: #666; font-size: 0.8rem; margin: 0; }
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 32px;
      color: #bbb;
      mat-icon { font-size: 48px; height: 48px; width: 48px; }
    }
  `],
})
export class DashboardComponent implements OnInit {
  private tripsService = inject(TripsService);
  private driversService = inject(DriversService);
  private vehiclesService = inject(VehiclesService);
  private clientsService = inject(ClientsService);

  isLoading = signal(true);
  recentTrips = signal<Trip[]>([]);
  driversCount = signal(0);
  vehiclesCount = signal(0);
  clientsCount = signal(0);
  tripsOnRoute = signal(0);

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    let loaded = 0;
    const done = () => { if (++loaded === 4) this.isLoading.set(false); };

    this.tripsService.getAll().subscribe({
      next: (trips) => {
        this.recentTrips.set(trips.slice(0, 8));
        this.tripsOnRoute.set(trips.filter(t => t.status === TripStatus.ON_ROUTE).length);
        done();
      },
      error: () => done(),
    });

    this.driversService.getAll().subscribe({ next: (d) => { this.driversCount.set(d.length); done(); }, error: () => done() });
    this.vehiclesService.getAll().subscribe({ next: (v) => { this.vehiclesCount.set(v.length); done(); }, error: () => done() });
    this.clientsService.getAll().subscribe({ next: (c) => { this.clientsCount.set(c.length); done(); }, error: () => done() });
  }

  getTripStatusLabel(status: TripStatus): string {
    return TripStatusLabels[status] ?? status;
  }
}
