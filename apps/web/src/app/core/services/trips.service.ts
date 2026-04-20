import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Trip, TripStatus, GpsCoordinate, Viatic } from '../models';

interface ApiResponse<T> { data: T; timestamp: string; }

@Injectable({ providedIn: 'root' })
export class TripsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/trips`;

  getAll(filters?: { status?: TripStatus; driverId?: string; vehicleId?: string; clientId?: string; dateFrom?: string; dateTo?: string }): Observable<Trip[]> {
    let params = new HttpParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => { if (v) params = params.set(k, v); });
    }
    return this.http.get<ApiResponse<Trip[]>>(this.base, { params }).pipe(map(r => r.data));
  }

  getOne(id: string): Observable<Trip> {
    return this.http.get<ApiResponse<Trip>>(`${this.base}/${id}`).pipe(map(r => r.data));
  }

  create(data: Partial<Trip>): Observable<Trip> {
    return this.http.post<ApiResponse<Trip>>(this.base, data).pipe(map(r => r.data));
  }

  update(id: string, data: Partial<Trip>): Observable<Trip> {
    return this.http.put<ApiResponse<Trip>>(`${this.base}/${id}`, data).pipe(map(r => r.data));
  }

  updateStatus(id: string, status: TripStatus, cancellationReason?: string): Observable<Trip> {
    return this.http.patch<ApiResponse<Trip>>(`${this.base}/${id}/status`, { status, cancellationReason }).pipe(map(r => r.data));
  }

  getMyTrips(): Observable<Trip[]> {
    return this.http.get<ApiResponse<Trip[]>>(`${this.base}/my-trips`).pipe(map(r => r.data));
  }

  getMyShipments(): Observable<Trip[]> {
    return this.http.get<ApiResponse<Trip[]>>(`${this.base}/my-shipments`).pipe(map(r => r.data));
  }

  addViatic(tripId: string, data: { amount: number; concept: string }): Observable<Viatic> {
    return this.http.post<ApiResponse<Viatic>>(`${this.base}/${tripId}/viatics`, data).pipe(map(r => r.data));
  }

  getRoute(tripId: string): Observable<GpsCoordinate[]> {
    return this.http.get<ApiResponse<GpsCoordinate[]>>(`${environment.apiUrl}/tracking/${tripId}/route`).pipe(map(r => r.data));
  }

  getLatestCoordinate(tripId: string): Observable<GpsCoordinate> {
    return this.http.get<ApiResponse<GpsCoordinate>>(`${environment.apiUrl}/tracking/${tripId}/latest`).pipe(map(r => r.data));
  }
}
