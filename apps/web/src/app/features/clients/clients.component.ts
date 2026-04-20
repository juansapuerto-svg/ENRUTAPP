import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { ClientsService } from '../../core/services/clients.service';
import { User } from '../../core/models';

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatTableModule, MatButtonModule,
    MatIconModule, MatFormFieldModule, MatInputModule, MatCardModule,
    MatSnackBarModule, MatProgressBarModule, NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <h1>Clientes</h1>
          <button mat-raised-button color="primary" (click)="openForm()">
            <mat-icon>business_center</mat-icon> Registrar cliente
          </button>
        </div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        @if (showForm()) {
          <mat-card class="form-card">
            <mat-card-header>
              <mat-card-title>{{ editingId() ? 'Editar cliente' : 'Nuevo cliente' }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <form [formGroup]="form" (ngSubmit)="save()" class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Nombre / Razón social</mat-label>
                  <input matInput formControlName="name" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Correo electrónico</mat-label>
                  <input matInput type="email" formControlName="email" />
                </mat-form-field>
                @if (!editingId()) {
                  <mat-form-field appearance="outline">
                    <mat-label>Contraseña inicial</mat-label>
                    <input matInput type="password" formControlName="password" />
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

        <mat-card>
          <mat-card-content>
            <table mat-table [dataSource]="clients()">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Nombre</th>
                <td mat-cell *matCellDef="let c">{{ c.name }}</td>
              </ng-container>
              <ng-container matColumnDef="email">
                <th mat-header-cell *matHeaderCellDef>Correo</th>
                <td mat-cell *matCellDef="let c">{{ c.email }}</td>
              </ng-container>
              <ng-container matColumnDef="phone">
                <th mat-header-cell *matHeaderCellDef>Teléfono</th>
                <td mat-cell *matCellDef="let c">{{ c.phone || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let c">
                  <span class="status-chip" [ngClass]="c.isActive ? 'available' : 'cancelled'">
                    {{ c.isActive ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let c">
                  <button mat-icon-button (click)="openForm(c)"><mat-icon>edit</mat-icon></button>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
            @if (clients().length === 0 && !isLoading()) {
              <div class="empty-state"><p>No hay clientes registrados.</p></div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </app-nav>
  `,
  styles: [`.form-card { margin-bottom: 16px; } .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0 16px; } .empty-state { padding: 24px; text-align: center; color: #999; }`],
})
export class ClientsComponent implements OnInit {
  private clientsService = inject(ClientsService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  clients = signal<User[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  showForm = signal(false);
  editingId = signal<string | null>(null);
  columns = ['name', 'email', 'phone', 'status', 'actions'];

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: [''],
    phone: [''],
  });

  ngOnInit(): void { this.loadClients(); }

  loadClients(): void {
    this.isLoading.set(true);
    this.clientsService.getAll().subscribe({ next: (c) => { this.clients.set(c); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }

  openForm(client?: User): void {
    this.editingId.set(client?.id ?? null);
    this.form.reset();
    if (client) {
      this.form.patchValue({ name: client.name, email: client.email, phone: client.phone ?? '' });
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
      ? this.clientsService.update(id, { name: name!, phone: phone ?? undefined })
      : this.clientsService.create({ name: name!, email: email!, password: password!, phone: phone ?? undefined });
    obs.subscribe({
      next: () => { this.snackBar.open('Cliente guardado.', 'OK', { duration: 3000, panelClass: 'success-snack' }); this.cancelForm(); this.loadClients(); this.isSaving.set(false); },
      error: (err) => { this.snackBar.open(err?.error?.message ?? 'Error.', 'OK', { duration: 4000, panelClass: 'error-snack' }); this.isSaving.set(false); },
    });
  }
}
