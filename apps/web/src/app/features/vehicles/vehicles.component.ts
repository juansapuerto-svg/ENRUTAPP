import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatExpansionModule } from '@angular/material/expansion';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { VehiclesService } from '../../core/services/vehicles.service';
import { Vehicle, VehicleStatus, VehicleStatusLabels, Maintenance, MaintenanceType, MaintenanceTypeLabels } from '../../core/models';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatTableModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCardModule, MatSnackBarModule, MatProgressBarModule, MatExpansionModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <h1>Vehículos</h1>
          <button mat-raised-button color="primary" (click)="openForm()">
            <mat-icon>add</mat-icon> Registrar vehículo
          </button>
        </div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        @if (showForm()) {
          <mat-card class="form-card">
            <mat-card-header>
              <mat-card-title>{{ editingId() ? 'Editar vehículo' : 'Nuevo vehículo' }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <form [formGroup]="form" (ngSubmit)="save()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Placa</mat-label>
                  <input matInput formControlName="plate" style="text-transform:uppercase" />
                  @if (form.get('plate')?.invalid && form.get('plate')?.touched) {
                    <mat-error>La placa es requerida (5-10 caracteres).</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Tipo de vehículo</mat-label>
                  <input matInput formControlName="type" placeholder="Camión de carga" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Capacidad (kg)</mat-label>
                  <input matInput type="number" formControlName="capacity" />
                </mat-form-field>
                <div class="form-actions">
                  <button mat-button type="button" (click)="cancelForm()">Cancelar</button>
                  <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || isSaving()">
                    {{ isSaving() ? 'Guardando…' : 'Guardar' }}
                  </button>
                </div>
              </form>
            </mat-card-content>
          </mat-card>
        }

        <!-- Tabla de vehículos -->
        <mat-card style="margin-bottom:16px">
          <mat-card-content>
            <table mat-table [dataSource]="vehicles()">
              <ng-container matColumnDef="plate">
                <th mat-header-cell *matHeaderCellDef>Placa</th>
                <td mat-cell *matCellDef="let v"><strong>{{ v.plate }}</strong></td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let v">{{ v.type }}</td>
              </ng-container>
              <ng-container matColumnDef="capacity">
                <th mat-header-cell *matHeaderCellDef>Capacidad (kg)</th>
                <td mat-cell *matCellDef="let v">{{ v.capacity | number }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let v">
                  <span class="status-chip" [ngClass]="v.status">{{ getStatusLabel(v.status) }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let v">
                  <button mat-icon-button (click)="openForm(v)" title="Editar"><mat-icon>edit</mat-icon></button>
                  <button mat-icon-button (click)="loadMaintenances(v.id)" title="Mantenimientos"><mat-icon>build</mat-icon></button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
            @if (vehicles().length === 0 && !isLoading()) {
              <div class="empty-state"><p>No hay vehículos registrados.</p></div>
            }
          </mat-card-content>
        </mat-card>

        <!-- Mantenimientos -->
        @if (selectedVehicleId()) {
          <mat-card>
            <mat-card-header>
              <mat-card-title>Mantenimientos del vehículo</mat-card-title>
              <span class="spacer"></span>
              <button mat-button (click)="selectedVehicleId.set(null)">Cerrar</button>
            </mat-card-header>
            <mat-card-content>
              <button mat-stroked-button color="primary" (click)="showMaintenanceForm.set(!showMaintenanceForm())" style="margin-bottom:16px">
                <mat-icon>add</mat-icon> Registrar mantenimiento
              </button>
              @if (showMaintenanceForm()) {
                <form [formGroup]="maintenanceForm" (ngSubmit)="saveMaintenance()" class="form-grid">
                  <mat-form-field appearance="outline">
                    <mat-label>Tipo</mat-label>
                    <mat-select formControlName="type">
                      <mat-option value="preventive">Preventivo</mat-option>
                      <mat-option value="corrective">Correctivo</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Descripción</mat-label>
                    <input matInput formControlName="description" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Costo (COP)</mat-label>
                    <input matInput type="number" formControlName="cost" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Fecha</mat-label>
                    <input matInput type="date" formControlName="date" />
                  </mat-form-field>
                  <div class="form-actions">
                    <button mat-raised-button color="primary" type="submit" [disabled]="maintenanceForm.invalid">Guardar</button>
                  </div>
                </form>
              }
              <table mat-table [dataSource]="maintenances()">
                <ng-container matColumnDef="date">
                  <th mat-header-cell *matHeaderCellDef>Fecha</th>
                  <td mat-cell *matCellDef="let m">{{ m.date | date:'dd/MM/yyyy' }}</td>
                </ng-container>
                <ng-container matColumnDef="type">
                  <th mat-header-cell *matHeaderCellDef>Tipo</th>
                  <td mat-cell *matCellDef="let m">{{ m.type === 'preventive' ? 'Preventivo' : 'Correctivo' }}</td>
                </ng-container>
                <ng-container matColumnDef="description">
                  <th mat-header-cell *matHeaderCellDef>Descripción</th>
                  <td mat-cell *matCellDef="let m">{{ m.description }}</td>
                </ng-container>
                <ng-container matColumnDef="cost">
                  <th mat-header-cell *matHeaderCellDef>Costo</th>
                  <td mat-cell *matCellDef="let m">$ {{ m.cost | number }}</td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="maintenanceCols"></tr>
                <tr mat-row *matRowDef="let row; columns: maintenanceCols"></tr>
              </table>
            </mat-card-content>
          </mat-card>
        }
      </div>
    </app-nav>
  `,
  styles: [`
    .form-card, .spacer { margin-bottom: 16px; }
    .spacer { flex: 1; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0 16px; }
    .empty-state { padding: 24px; text-align: center; color: #999; }
  `],
})
export class VehiclesComponent implements OnInit {
  private vehiclesService = inject(VehiclesService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  vehicles = signal<Vehicle[]>([]);
  maintenances = signal<Maintenance[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  showForm = signal(false);
  showMaintenanceForm = signal(false);
  editingId = signal<string | null>(null);
  selectedVehicleId = signal<string | null>(null);
  columns = ['plate', 'type', 'capacity', 'status', 'actions'];
  maintenanceCols = ['date', 'type', 'description', 'cost'];

  form = this.fb.group({
    plate: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(10)]],
    type: ['', Validators.required],
    capacity: [null, [Validators.required, Validators.min(1)]],
  });

  maintenanceForm = this.fb.group({
    type: ['preventive', Validators.required],
    description: ['', Validators.required],
    cost: [null, [Validators.required, Validators.min(0)]],
    date: ['', Validators.required],
  });

  ngOnInit(): void { this.loadVehicles(); }

  loadVehicles(): void {
    this.isLoading.set(true);
    this.vehiclesService.getAll().subscribe({ next: (v) => { this.vehicles.set(v); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }

  loadMaintenances(vehicleId: string): void {
    this.selectedVehicleId.set(vehicleId);
    this.vehiclesService.getMaintenances(vehicleId).subscribe({ next: (m) => this.maintenances.set(m) });
  }

  openForm(vehicle?: Vehicle): void {
    this.editingId.set(vehicle?.id ?? null);
    this.form.reset();
    if (vehicle) this.form.patchValue({ plate: vehicle.plate, type: vehicle.type, capacity: vehicle.capacity as any });
    this.showForm.set(true);
  }

  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); }

  save(): void {
    if (this.form.invalid) return;
    this.isSaving.set(true);
    const { plate, type, capacity } = this.form.value;
    const id = this.editingId();
    const obs = id
      ? this.vehiclesService.update(id, { plate: plate!, type: type!, capacity: capacity! })
      : this.vehiclesService.create({ plate: plate!, type: type!, capacity: capacity! });
    obs.subscribe({
      next: () => { this.snackBar.open('Vehículo guardado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.cancelForm(); this.loadVehicles(); this.isSaving.set(false); },
      error: (err) => { this.snackBar.open(err?.error?.message ?? 'Error al guardar.', 'OK', { duration: 4000, panelClass: 'error-snack' }); this.isSaving.set(false); },
    });
  }

  saveMaintenance(): void {
    if (this.maintenanceForm.invalid || !this.selectedVehicleId()) return;
    const { type, description, cost, date } = this.maintenanceForm.value;
    this.vehiclesService.createMaintenance(this.selectedVehicleId()!, { type: type!, description: description!, cost: cost!, date: date! }).subscribe({
      next: () => { this.snackBar.open('Mantenimiento registrado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.loadMaintenances(this.selectedVehicleId()!); this.showMaintenanceForm.set(false); this.maintenanceForm.reset({ type: 'preventive' }); },
      error: (err) => this.snackBar.open(err?.error?.message ?? 'Error al guardar.', 'OK', { duration: 4000, panelClass: 'error-snack' }),
    });
  }

  getStatusLabel(status: VehicleStatus): string { return VehicleStatusLabels[status] ?? status; }
}
