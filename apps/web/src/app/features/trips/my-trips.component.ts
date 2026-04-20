import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { TripsService } from '../../core/services/trips.service';
import { IncidentsService } from '../../core/services/incidents.service';
import { Trip, TripStatus, TripStatusLabels, IncidentType, IncidentTypeLabels } from '../../core/models';

@Component({
  selector: 'app-my-trips',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, RouterModule, MatTableModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCardModule,
    MatSnackBarModule, MatProgressBarModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header"><h1>Mis Viajes</h1></div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        <!-- Formulario novedad -->
        @if (incidentTripId()) {
          <mat-card class="form-card">
            <mat-card-header><mat-card-title>Registrar novedad</mat-card-title></mat-card-header>
            <mat-card-content>
              <form [formGroup]="incidentForm" (ngSubmit)="saveIncident()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Tipo de novedad</mat-label>
                  <mat-select formControlName="type">
                    @for (t of incidentTypes; track t.value) {
                      <mat-option [value]="t.value">{{ t.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" style="grid-column:1/-1">
                  <mat-label>Descripción</mat-label>
                  <textarea matInput formControlName="description" rows="3"></textarea>
                </mat-form-field>
                <div class="form-actions">
                  <button mat-button type="button" (click)="incidentTripId.set(null)">Cancelar</button>
                  <button mat-raised-button color="warn" type="submit" [disabled]="incidentForm.invalid">Reportar</button>
                </div>
              </form>
            </mat-card-content>
          </mat-card>
        }

        <!-- Viáticos -->
        @if (viaticTripId()) {
          <mat-card class="form-card">
            <mat-card-header><mat-card-title>Registrar viático</mat-card-title></mat-card-header>
            <mat-card-content>
              <form [formGroup]="viaticForm" (ngSubmit)="saveViatic()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Concepto</mat-label>
                  <input matInput formControlName="concept" placeholder="Peaje Tuta" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Monto (COP)</mat-label>
                  <input matInput type="number" formControlName="amount" />
                </mat-form-field>
                <div class="form-actions">
                  <button mat-button type="button" (click)="viaticTripId.set(null)">Cancelar</button>
                  <button mat-raised-button color="primary" type="submit" [disabled]="viaticForm.invalid">Guardar</button>
                </div>
              </form>
            </mat-card-content>
          </mat-card>
        }

        <!-- Cambio de estado -->
        @if (statusTripId()) {
          <mat-card class="form-card">
            <mat-card-header><mat-card-title>Actualizar estado del viaje</mat-card-title></mat-card-header>
            <mat-card-content>
              <div class="status-form">
                <mat-form-field appearance="outline">
                  <mat-label>Nuevo estado</mat-label>
                  <mat-select [(ngModel)]="newStatus">
                    @for (t of validTransitions(); track t.value) {
                      <mat-option [value]="t.value">{{ t.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <div class="form-actions">
                  <button mat-button (click)="statusTripId.set(null)">Cancelar</button>
                  <button mat-raised-button color="primary" [disabled]="!newStatus" (click)="applyStatus()">Aplicar</button>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        }

        <div class="trips-cards">
          @for (trip of trips(); track trip.id) {
            <mat-card class="trip-card">
              <mat-card-header>
                <mat-card-title>{{ trip.origin }} → {{ trip.destination }}</mat-card-title>
                <mat-card-subtitle>{{ trip.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</mat-card-subtitle>
                <span class="spacer"></span>
                <span class="status-chip" [ngClass]="trip.status">{{ getStatusLabel(trip.status) }}</span>
              </mat-card-header>
              <mat-card-content>
                <p><strong>Cliente:</strong> {{ trip.client?.name ?? '—' }}</p>
                <p><strong>Vehículo:</strong> {{ trip.vehicle?.plate ?? '—' }}</p>
              </mat-card-content>
              <mat-card-actions>
                @if (trip.status === 'scheduled') {
                  <button mat-button color="primary" (click)="openStatusChange(trip)">
                    <mat-icon>play_arrow</mat-icon> Iniciar ruta
                  </button>
                }
                @if (trip.status === 'on_route') {
                  <button mat-button color="accent" (click)="openStatusChange(trip)">
                    <mat-icon>check_circle</mat-icon> Marcar entregado
                  </button>
                  <button mat-button color="warn" (click)="incidentTripId.set(trip.id)">
                    <mat-icon>warning</mat-icon> Novedad
                  </button>
                  <button mat-button (click)="viaticTripId.set(trip.id)">
                    <mat-icon>receipt</mat-icon> Viático
                  </button>
                  <a mat-button [routerLink]="['/tracking', trip.id]">
                    <mat-icon>my_location</mat-icon> Mapa
                  </a>
                }
              </mat-card-actions>
            </mat-card>
          }
          @if (trips().length === 0 && !isLoading()) {
            <div class="empty-state"><mat-icon>local_shipping</mat-icon><p>No tiene viajes asignados.</p></div>
          }
        </div>
      </div>
    </app-nav>
  `,
  styles: [`
    .trips-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    .trip-card mat-card-header { flex-wrap: wrap; }
    .spacer { flex: 1; }
    .form-card { margin-bottom: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0 16px; }
    .status-form { max-width: 360px; }
    .empty-state { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 48px; color: #bbb; mat-icon { font-size: 48px; width: 48px; height: 48px; } }
  `],
})
export class MyTripsComponent implements OnInit {
  private tripsService = inject(TripsService);
  private incidentsService = inject(IncidentsService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  trips = signal<Trip[]>([]);
  isLoading = signal(false);
  incidentTripId = signal<string | null>(null);
  viaticTripId = signal<string | null>(null);
  statusTripId = signal<string | null>(null);
  newStatus = '';
  validTransitions = signal<{ value: string; label: string }[]>([]);

  incidentTypes = Object.entries(IncidentTypeLabels).map(([value, label]) => ({ value, label }));

  incidentForm = this.fb.group({
    type: ['', Validators.required],
    description: ['', [Validators.required, Validators.minLength(5)]],
  });

  viaticForm = this.fb.group({
    concept: ['', Validators.required],
    amount: [null, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void { this.loadTrips(); }

  loadTrips(): void {
    this.isLoading.set(true);
    this.tripsService.getMyTrips().subscribe({ next: (t) => { this.trips.set(t); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }

  openStatusChange(trip: Trip): void {
    this.statusTripId.set(trip.id);
    this.newStatus = '';
    const transMap: Record<string, { value: string; label: string }[]> = {
      scheduled: [{ value: 'on_route', label: 'Iniciar ruta' }],
      on_route:  [{ value: 'delivered', label: 'Entregado' }],
    };
    this.validTransitions.set(transMap[trip.status] ?? []);
  }

  applyStatus(): void {
    const id = this.statusTripId();
    if (!id || !this.newStatus) return;
    this.tripsService.updateStatus(id, this.newStatus as TripStatus).subscribe({
      next: () => { this.snackBar.open('Estado actualizado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.statusTripId.set(null); this.loadTrips(); },
      error: (err) => this.snackBar.open(err?.error?.message ?? 'Error.', 'OK', { duration: 4000, panelClass: 'error-snack' }),
    });
  }

  saveIncident(): void {
    const id = this.incidentTripId();
    if (!id || this.incidentForm.invalid) return;
    const { type, description } = this.incidentForm.value;
    this.incidentsService.create(id, { type: type as IncidentType, description: description! }).subscribe({
      next: () => { this.snackBar.open('Novedad registrada.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.incidentTripId.set(null); this.incidentForm.reset(); },
      error: (err) => this.snackBar.open(err?.error?.message ?? 'Error.', 'OK', { duration: 4000, panelClass: 'error-snack' }),
    });
  }

  saveViatic(): void {
    const id = this.viaticTripId();
    if (!id || this.viaticForm.invalid) return;
    const { concept, amount } = this.viaticForm.value;
    this.tripsService.addViatic(id, { concept: concept!, amount: amount! }).subscribe({
      next: () => { this.snackBar.open('Viático registrado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.viaticTripId.set(null); this.viaticForm.reset(); },
      error: (err) => this.snackBar.open(err?.error?.message ?? 'Error.', 'OK', { duration: 4000, panelClass: 'error-snack' }),
    });
  }

  getStatusLabel(status: TripStatus): string { return TripStatusLabels[status] ?? status; }
}
