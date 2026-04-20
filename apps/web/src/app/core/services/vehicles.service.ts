import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Vehicle, VehicleStatus, Maintenance } from '../models';

interface ApiResponse<T> { data: T; }

@Injectable({ providedIn: 'root' })
export class VehiclesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/vehicles`;

  getAll(): Observable<Vehicle[]> {
    return this.http.get<ApiResponse<Vehicle[]>>(this.base).pipe(map(r => r.data));
  }

  create(data: { plate: string; type: string; capacity: number }): Observable<Vehicle> {
    return this.http.post<ApiResponse<Vehicle>>(this.base, data).pipe(map(r => r.data));
  }

  update(id: string, data: Partial<Vehicle>): Observable<Vehicle> {
    return this.http.put<ApiResponse<Vehicle>>(`${this.base}/${id}`, data).pipe(map(r => r.data));
  }

  setStatus(id: string, status: VehicleStatus): Observable<Vehicle> {
    return this.http.patch<ApiResponse<Vehicle>>(`${this.base}/${id}/status`, { status }).pipe(map(r => r.data));
  }

  getMaintenances(vehicleId: string): Observable<Maintenance[]> {
    return this.http.get<ApiResponse<Maintenance[]>>(`${this.base}/${vehicleId}/maintenances`).pipe(map(r => r.data));
  }

  createMaintenance(vehicleId: string, data: { type: string; description: string; cost: number; date: string }): Observable<Maintenance> {
    return this.http.post<ApiResponse<Maintenance>>(`${this.base}/${vehicleId}/maintenances`, data).pipe(map(r => r.data));
  }
}
