import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { IncidentsService } from '../../core/services/incidents.service';
import { Incident, IncidentTypeLabels } from '../../core/models';

@Component({
  selector: 'app-incidents',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatCardModule, MatIconModule, MatProgressBarModule, NavComponent],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header"><h1>Historial de Novedades</h1></div>
        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
        <mat-card>
          <mat-card-content>
            <table mat-table [dataSource]="incidents()">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Fecha</th>
                <td mat-cell *matCellDef="let i">{{ i.reportedAt | date:'dd/MM/yyyy HH:mm' }}</td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let i">{{ getTypeLabel(i.type) }}</td>
              </ng-container>
              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Descripción</th>
                <td mat-cell *matCellDef="let i">{{ i.description }}</td>
              </ng-container>
              <ng-container matColumnDef="reporter">
                <th mat-header-cell *matHeaderCellDef>Reportado por</th>
                <td mat-cell *matCellDef="let i">{{ i.reportedBy?.name ?? '—' }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="columns"></tr>
              <tr mat-row *matRowDef="let row; columns: columns"></tr>
            </table>
            @if (incidents().length === 0 && !isLoading()) {
              <div class="empty-state"><p>No hay novedades registradas.</p></div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    </app-nav>
  `,
  styles: [`.empty-state { padding: 32px; text-align: center; color: #999; }`],
})
export class IncidentsComponent implements OnInit {
  private incidentsService = inject(IncidentsService);
  incidents = signal<Incident[]>([]);
  isLoading = signal(false);
  columns = ['date', 'type', 'description', 'reporter'];

  ngOnInit(): void {
    this.isLoading.set(true);
    this.incidentsService.getAll().subscribe({ next: (i) => { this.incidents.set(i); this.isLoading.set(false); }, error: () => this.isLoading.set(false) });
  }

  getTypeLabel(type: string): string { return (IncidentTypeLabels as any)[type] ?? type; }
}
