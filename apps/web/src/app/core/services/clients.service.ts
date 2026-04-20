import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { User } from '../models';

interface ApiResponse<T> { data: T; }

@Injectable({ providedIn: 'root' })
export class ClientsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/clients`;

  getAll(): Observable<User[]> {
    return this.http.get<ApiResponse<User[]>>(this.base).pipe(map(r => r.data));
  }

  create(data: { name: string; email: string; password: string; phone?: string }): Observable<User> {
    return this.http.post<ApiResponse<User>>(this.base, data).pipe(map(r => r.data));
  }

  update(id: string, data: { name?: string; phone?: string }): Observable<User> {
    return this.http.put<ApiResponse<User>>(`${this.base}/${id}`, data).pipe(map(r => r.data));
  }
}
