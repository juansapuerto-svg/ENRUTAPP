import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Incident, IncidentType } from '../models';

interface ApiResponse<T> { data: T; }

@Injectable({ providedIn: 'root' })
export class IncidentsService {
  private http = inject(HttpClient);

  getByTrip(tripId: string): Observable<Incident[]> {
    return this.http.get<ApiResponse<Incident[]>>(`${environment.apiUrl}/trips/${tripId}/incidents`).pipe(map(r => r.data));
  }

  create(tripId: string, data: { type: IncidentType; description: string }): Observable<Incident> {
    return this.http.post<ApiResponse<Incident>>(`${environment.apiUrl}/trips/${tripId}/incidents`, data).pipe(map(r => r.data));
  }

  getAll(filters?: { driverId?: string; vehicleId?: string; dateFrom?: string; dateTo?: string }): Observable<Incident[]> {
    return this.http.get<ApiResponse<Incident[]>>(`${environment.apiUrl}/incidents`, { params: filters as any }).pipe(map(r => r.data));
  }
}
