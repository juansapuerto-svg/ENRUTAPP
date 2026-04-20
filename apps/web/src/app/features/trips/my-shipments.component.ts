import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { TripsService } from '../../core/services/trips.service';
import { Trip, TripStatus, TripStatusLabels } from '../../core/models';

@Component({
  selector: 'app-my-shipments',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatCardModule, MatButtonModule,
    MatIconModule, MatProgressBarModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header"><h1>Mis Envíos</h1></div>
        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
        <div class="shipments-grid">
          @for (trip of trips(); track trip.id) {
            <mat-card>
              <mat-card-header>
                <mat-icon mat-card-avatar>inventory</mat-icon>
                <mat-card-title>{{ trip.origin }} → {{ trip.destination }}</mat-card-title>
                <mat-card-subtitle>{{ trip.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</mat-card-subtitle>
              </mat-card-header>
              <mat-card-content>
                <p><strong>Conductor:</strong> {{ trip.driver?.name ?? '—' }}</p>
                <p><strong>Vehículo:</strong> {{ trip.vehicle?.plate ?? '—' }}</p>
                <span class="status-chip" [ngClass]="trip.status">{{ getStatusLabel(trip.status) }}</span>
              </mat-card-content>
              <mat-card-actions>
                @if (trip.status === 'on_route') {
                  <a mat-button color="primary" [routerLink]="['/tracking', trip.id]">
                    <mat-icon>my_location</mat-icon> Ver en mapa
                  </a>
                }
              </mat-card-actions>
            </mat-card>
          }
          @if (trips().length === 0 && !isLoading()) {
            <div class="empty-state"><mat-icon>inbox</mat-icon><p>No tiene envíos registrados.</p></div>
          }
        </div>
      </div>
    </app-nav>
  `,
  styles: [`
    .shipments-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 48px; color: #bbb; mat-icon { font-size: 48px; width: 48px; height: 48px; } }
  `],
})
export class MyShipmentsComponent implements OnInit {
  private tripsService = inject(TripsService);
  trips = signal<Trip[]>([]);
  isLoading = signal(false);

  ngOnInit(): void {
    this.isLoading.set(true);
    this.tripsService.getMyShipments().subscribe({ next: (t) => { this.trips.set(t); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }
  getStatusLabel(status: TripStatus): string { return TripStatusLabels[status] ?? status; }
}
