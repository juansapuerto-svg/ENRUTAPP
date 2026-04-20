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
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { TripsService } from '../../core/services/trips.service';
import { DriversService } from '../../core/services/drivers.service';
import { VehiclesService } from '../../core/services/vehicles.service';
import { ClientsService } from '../../core/services/clients.service';
import { Trip, TripStatus, TripStatusLabels, User, Vehicle, VehicleStatus } from '../../core/models';

@Component({
  selector: 'app-trips',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, RouterModule, MatTableModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCardModule,
    MatSnackBarModule, MatProgressBarModule, MatChipsModule, MatDialogModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <h1>Viajes</h1>
          <button mat-raised-button color="primary" (click)="openForm()">
            <mat-icon>add_road</mat-icon> Nuevo viaje
          </button>
        </div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        <!-- Filtros -->
        <mat-card style="margin-bottom:16px">
          <mat-card-content>
            <div class="filters-row">
              <mat-form-field appearance="outline" style="flex:1;min-width:160px">
                <mat-label>Filtrar por estado</mat-label>
                <mat-select [(ngModel)]="filterStatus" (selectionChange)="loadTrips()">
                  <mat-option value="">Todos</mat-option>
                  @for (s of statuses; track s.value) {
                    <mat-option [value]="s.value">{{ s.label }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Formulario nuevo viaje -->
        @if (showForm()) {
          <mat-card class="form-card">
            <mat-card-header>
              <mat-card-title>Nuevo viaje</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <form [formGroup]="form" (ngSubmit)="save()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Conductor</mat-label>
                  <mat-select formControlName="driverId">
                    @for (d of drivers(); track d.id) {
                      <mat-option [value]="d.id">{{ d.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Vehículo (disponibles)</mat-label>
                  <mat-select formControlName="vehicleId">
                    @for (v of availableVehicles(); track v.id) {
                      <mat-option [value]="v.id">{{ v.plate }} — {{ v.type }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Cliente</mat-label>
                  <mat-select formControlName="clientId">
                    @for (c of clients(); track c.id) {
                      <mat-option [value]="c.id">{{ c.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Origen</mat-label>
                  <input matInput formControlName="origin" placeholder="Duitama, Boyacá" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Destino</mat-label>
                  <input matInput formControlName="destination" placeholder="Bogotá D.C." />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Fecha y hora programada</mat-label>
                  <input matInput type="datetime-local" formControlName="scheduledAt" />
                </mat-form-field>
                <div class="form-actions" style="grid-column:1/-1">
                  <button mat-button type="button" (click)="showForm.set(false)">Cancelar</button>
                  <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || isSaving()">
                    {{ isSaving() ? 'Creando viaje…' : 'Crear viaje' }}
                  </button>
                </div>
              </form>
            </mat-card-content>
          </mat-card>
        }

        <!-- Cambio de estado -->
        @if (statusTripId()) {
          <mat-card class="form-card">
            <mat-card-header><mat-card-title>Cambiar estado del viaje</mat-card-title></mat-card-header>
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
                @if (newStatus === 'cancelled') {
                  <mat-form-field appearance="outline" style="width:100%">
                    <mat-label>Motivo de cancelación</mat-label>
                    <input matInput [(ngModel)]="cancellationReason" />
                  </mat-form-field>
                }
                <div class="form-actions">
                  <button mat-button (click)="statusTripId.set(null)">Cancelar</button>
                  <button mat-raised-button color="primary" [disabled]="!newStatus" (click)="applyStatus()">Aplicar</button>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        }

        <!-- Tabla -->
        <mat-card>
          <mat-card-content>
            <table mat-table [dataSource]="trips()">
              <ng-container matColumnDef="route">
                <th mat-header-cell *matHeaderCellDef>Ruta</th>
                <td mat-cell *matCellDef="let t">
                  <strong>{{ t.origin }}</strong><br>
                  <small>→ {{ t.destination }}</small>
                </td>
              </ng-container>
              <ng-container matColumnDef="driver">
                <th mat-header-cell *matHeaderCellDef>Conductor</th>
                <td mat-cell *matCellDef="let t">{{ t.driver?.name ?? '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="vehicle">
                <th mat-header-cell *matHeaderCellDef>Vehículo</th>
                <td mat-cell *matCellDef="let t">{{ t.vehicle?.plate ?? '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="scheduled">
                <th mat-header-cell *matHeaderCellDef>Fecha</th>
                <td mat-cell *matCellDef="let t">{{ t.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let t">
                  <span class="status-chip" [ngClass]="t.status">{{ getStatusLabel(t.status) }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let t">
                  <button mat-icon-button (click)="openStatusChange(t)" title="Cambiar estado"
                          [disabled]="t.status === 'delivered' || t.status === 'cancelled'">
                    <mat-icon>swap_horiz</mat-icon>
                  </button>
                  @if (t.status === 'on_route') {
                    <a mat-icon-button [routerLink]="['/tracking', t.id]" title="Ver en mapa">
                      <mat-icon>my_location</mat-icon>
                    </a>
                  }
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
            @if (trips().length === 0 && !isLoading()) {
              <div class="empty-state"><p>No hay viajes con los filtros seleccionados.</p></div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </app-nav>
  `,
  styles: [`
    .form-card { margin-bottom: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0 16px; }
    .filters-row { display: flex; gap: 16px; flex-wrap: wrap; padding-top: 8px; }
    .status-form { display: flex; flex-direction: column; gap: 12px; max-width: 400px; }
    .empty-state { padding: 32px; text-align: center; color: #999; }
  `],
})
export class TripsComponent implements OnInit {
  private tripsService = inject(TripsService);
  private driversService = inject(DriversService);
  private vehiclesService = inject(VehiclesService);
  private clientsService = inject(ClientsService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  trips = signal<Trip[]>([]);
  drivers = signal<User[]>([]);
  vehicles = signal<Vehicle[]>([]);
  clients = signal<User[]>([]);
  availableVehicles = signal<Vehicle[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  showForm = signal(false);
  statusTripId = signal<string | null>(null);
  statusTrip = signal<Trip | null>(null);
  newStatus = '';
  cancellationReason = '';
  filterStatus = '';
  columns = ['route', 'driver', 'vehicle', 'scheduled', 'status', 'actions'];

  statuses = [
    { value: TripStatus.SCHEDULED, label: 'Programado' },
    { value: TripStatus.ON_ROUTE, label: 'En ruta' },
    { value: TripStatus.DELIVERED, label: 'Entregado' },
    { value: TripStatus.CANCELLED, label: 'Cancelado' },
  ];

  validTransitions = signal<{ value: string; label: string }[]>([]);

  form = this.fb.group({
    driverId: ['', Validators.required],
    vehicleId: ['', Validators.required],
    clientId: ['', Validators.required],
    origin: ['', [Validators.required, Validators.minLength(3)]],
    destination: ['', [Validators.required, Validators.minLength(3)]],
    scheduledAt: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadTrips();
    this.driversService.getAll().subscribe({ next: (d) => this.drivers.set(d) });
    this.vehiclesService.getAll().subscribe({ next: (v) => {
      this.vehicles.set(v);
      this.availableVehicles.set(v.filter(x => x.status === VehicleStatus.AVAILABLE));
    }});
    this.clientsService.getAll().subscribe({ next: (c) => this.clients.set(c) });
  }

  loadTrips(): void {
    this.isLoading.set(true);
    const filter = this.filterStatus ? { status: this.filterStatus as TripStatus } : {};
    this.tripsService.getAll(filter).subscribe({ next: (t) => { this.trips.set(t); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }

  openForm(): void { this.form.reset(); this.showForm.set(true); }

  save(): void {
    if (this.form.invalid) return;
    this.isSaving.set(true);
    const v = this.form.value;
    this.tripsService.create({ ...v, scheduledAt: new Date(v.scheduledAt!).toISOString() } as any).subscribe({
      next: () => { this.snackBar.open('Viaje creado exitosamente.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.showForm.set(false); this.loadTrips(); this.isSaving.set(false); },
      error: (err) => { this.snackBar.open(err?.error?.message ?? 'Error al crear viaje.', 'OK', { duration: 4000, panelClass: 'error-snack' }); this.isSaving.set(false); },
    });
  }

  openStatusChange(trip: Trip): void {
    this.statusTripId.set(trip.id);
    this.statusTrip.set(trip);
    this.newStatus = '';
    this.cancellationReason = '';
    const transMap: Record<string, { value: string; label: string }[]> = {
      scheduled: [{ value: 'on_route', label: 'En ruta' }, { value: 'cancelled', label: 'Cancelar' }],
      on_route:  [{ value: 'delivered', label: 'Entregado' }],
    };
    this.validTransitions.set(transMap[trip.status] ?? []);
  }

  applyStatus(): void {
    const id = this.statusTripId();
    if (!id || !this.newStatus) return;
    this.tripsService.updateStatus(id, this.newStatus as TripStatus, this.cancellationReason || undefined).subscribe({
      next: () => { this.snackBar.open('Estado actualizado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.statusTripId.set(null); this.loadTrips(); },
      error: (err) => this.snackBar.open(err?.error?.message ?? 'Error.', 'OK', { duration: 4000, panelClass: 'error-snack' }),
    });
  }

  getStatusLabel(status: TripStatus): string { return TripStatusLabels[status] ?? status; }
}
