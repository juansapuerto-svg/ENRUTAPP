import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { DriversService } from '../../core/services/drivers.service';
import { User } from '../../core/models';

@Component({
  selector: 'app-drivers',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatTableModule, MatButtonModule,
    MatIconModule, MatDialogModule, MatFormFieldModule, MatInputModule,
    MatCardModule, MatSnackBarModule, MatProgressBarModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <h1>Conductores</h1>
          <button mat-raised-button color="primary" (click)="openForm()">
            <mat-icon>person_add</mat-icon> Registrar conductor
          </button>
        </div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        <!-- Formulario inline -->
        @if (showForm()) {
          <mat-card class="form-card">
            <mat-card-header>
              <mat-card-title>{{ editingId() ? 'Editar conductor' : 'Nuevo conductor' }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <form [formGroup]="form" (ngSubmit)="save()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Nombre completo</mat-label>
                  <input matInput formControlName="name" />
                  @if (form.get('name')?.invalid && form.get('name')?.touched) {
                    <mat-error>El nombre es requerido (mín. 2 caracteres).</mat-error>
                  }
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Correo electrónico</mat-label>
                  <input matInput type="email" formControlName="email" />
                  @if (form.get('email')?.invalid && form.get('email')?.touched) {
                    <mat-error>Correo inválido.</mat-error>
                  }
                </mat-form-field>
                @if (!editingId()) {
                  <mat-form-field appearance="outline">
                    <mat-label>Contraseña inicial</mat-label>
                    <input matInput type="password" formControlName="password" />
                    @if (form.get('password')?.invalid && form.get('password')?.touched) {
                      <mat-error>Mín. 8 caracteres.</mat-error>
                    }
                  </mat-form-field>
                }
                <mat-form-field appearance="outline">
                  <mat-label>Teléfono (opcional)</mat-label>
                  <input matInput formControlName="phone" />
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

        <!-- Tabla -->
        <mat-card>
          <mat-card-content>
            <table mat-table [dataSource]="drivers()">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Nombre</th>
                <td mat-cell *matCellDef="let d">{{ d.name }}</td>
              </ng-container>
              <ng-container matColumnDef="email">
                <th mat-header-cell *matHeaderCellDef>Correo</th>
                <td mat-cell *matCellDef="let d">{{ d.email }}</td>
              </ng-container>
              <ng-container matColumnDef="phone">
                <th mat-header-cell *matHeaderCellDef>Teléfono</th>
                <td mat-cell *matCellDef="let d">{{ d.phone || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let d">
                  <span class="status-chip" [ngClass]="d.isActive ? 'available' : 'cancelled'">
                    {{ d.isActive ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let d">
                  <button mat-icon-button (click)="openForm(d)" title="Editar">
                    <mat-icon>edit</mat-icon>
                  </button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
            @if (drivers().length === 0 && !isLoading()) {
              <div class="empty-state"><p>No hay conductores registrados.</p></div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </app-nav>
  `,
  styles: [`
    .form-card { margin-bottom: 16px; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0 16px; }
    .empty-state { padding: 32px; text-align: center; color: #999; }
  `],
})
export class DriversComponent implements OnInit {
  private driversService = inject(DriversService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  drivers = signal<User[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  showForm = signal(false);
  editingId = signal<string | null>(null);
  columns = ['name', 'email', 'phone', 'status', 'actions'];

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.minLength(8)]],
    phone: [''],
  });

  ngOnInit(): void { this.loadDrivers(); }

  loadDrivers(): void {
    this.isLoading.set(true);
    this.driversService.getAll().subscribe({
      next: (d) => { this.drivers.set(d); this.isLoading.set(false); },
      error: () => this.isLoading.set(false),
    });
  }

  openForm(driver?: User): void {
    this.editingId.set(driver?.id ?? null);
    this.form.reset();
    if (driver) {
      this.form.patchValue({ name: driver.name, email: driver.email, phone: driver.phone ?? '' });
      this.form.get('password')?.clearValidators();
    } else {
      this.form.get('password')?.setValidators([Validators.required, Validators.minLength(8)]);
    }
    this.form.get('password')?.updateValueAndValidity();
    this.showForm.set(true);
  }

  cancelForm(): void { this.showForm.set(false); this.editingId.set(null); }

  save(): void {
    if (this.form.invalid) return;
    this.isSaving.set(true);
    const { name, email, password, phone } = this.form.value;
    const id = this.editingId();

    const obs = id
      ? this.driversService.update(id, { name: name!, phone: phone ?? undefined })
      : this.driversService.create({ name: name!, email: email!, password: password!, phone: phone ?? undefined });

    obs.subscribe({
      next: () => {
        this.snackBar.open(id ? 'Conductor actualizado.' : 'Conductor registrado.', 'OK', { duration: 3000, panelClass: 'success-snack' });
        this.cancelForm();
        this.loadDrivers();
        this.isSaving.set(false);
      },
      error: (err) => {
        this.snackBar.open(err?.error?.message ?? 'Error al guardar.', 'OK', { duration: 4000, panelClass: 'error-snack' });
        this.isSaving.set(false);
      },
    });
  }
}
