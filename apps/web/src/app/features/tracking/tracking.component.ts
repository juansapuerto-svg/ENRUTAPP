import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  effect,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { GoogleMapsModule } from '@angular/google-maps';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { NavComponent } from '../../shared/components/nav/nav.component';
import { TrackingService } from '../../core/services/tracking.service';
import { TripsService } from '../../core/services/trips.service';
import { Trip, GpsCoordinate, TripStatusLabels, TripStatus } from '../../core/models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-tracking',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    GoogleMapsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
    NavComponent,
  ],
  template: `
    <app-nav>
      <div class="page-container">
        <div class="page-header">
          <div>
            <h1>Seguimiento en tiempo real</h1>
            @if (trip()) {
              <p class="route-subtitle">{{ trip()!.origin }} → {{ trip()!.destination }}</p>
            }
          </div>
          <a mat-stroked-button routerLink="/trips">
            <mat-icon>arrow_back</mat-icon> Volver
          </a>
        </div>

        @if (isLoading()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }

        @if (trip()) {
          <div class="tracking-layout">
            <!-- Mapa -->
            <mat-card class="map-card">
              <mat-card-content style="padding:0">
                @if (mapsLoaded()) {
                  <google-map
                    [height]="'500px'"
                    [width]="'100%'"
                    [center]="mapCenter()"
                    [zoom]="13"
                    [options]="mapOptions">

                    <!-- Marcador posición actual -->
                    @if (currentPosition()) {
                      <map-marker
                        [position]="currentPosition()!"
                        [options]="{ title: 'Posición actual', icon: { url: 'https://maps.google.com/mapfiles/ms/icons/truck.png' } }">
                      </map-marker>
                    }

                    <!-- Ruta recorrida -->
                    @if (routePath().length > 1) {
                      <map-polyline [path]="routePath()" [options]="polylineOptions">
                      </map-polyline>
                    }
                  </google-map>
                } @else {
                  <div class="map-placeholder">
                    <mat-icon>map</mat-icon>
                    <p>Cargando mapa…</p>
                    <p class="hint">Configure GOOGLE_MAPS_API_KEY en environment.ts</p>
                  </div>
                }
              </mat-card-content>
            </mat-card>

            <!-- Información del viaje -->
            <mat-card class="info-card">
              <mat-card-header>
                <mat-card-title>Información del viaje</mat-card-title>
              </mat-card-header>
              <mat-card-content>
                <div class="info-item">
                  <mat-icon>person</mat-icon>
                  <div>
                    <p class="info-label">Conductor</p>
                    <p class="info-value">{{ trip()!.driver?.name ?? '—' }}</p>
                  </div>
                </div>
                <div class="info-item">
                  <mat-icon>directions_car</mat-icon>
                  <div>
                    <p class="info-label">Vehículo</p>
                    <p class="info-value">{{ trip()!.vehicle?.plate ?? '—' }}</p>
                  </div>
                </div>
                <div class="info-item">
                  <mat-icon>schedule</mat-icon>
                  <div>
                    <p class="info-label">Fecha programada</p>
                    <p class="info-value">{{ trip()!.scheduledAt | date:'dd/MM/yyyy HH:mm' }}</p>
                  </div>
                </div>
                <div class="info-item">
                  <mat-icon>info</mat-icon>
                  <div>
                    <p class="info-label">Estado</p>
                    <span class="status-chip" [ngClass]="trip()!.status">
                      {{ getStatusLabel(trip()!.status) }}
                    </span>
                  </div>
                </div>
                @if (lastCoord()) {
                  <div class="info-item">
                    <mat-icon>my_location</mat-icon>
                    <div>
                      <p class="info-label">Última posición</p>
                      <p class="info-value">
                        {{ lastCoord()!.latitude | number:'1.4-6' }},
                        {{ lastCoord()!.longitude | number:'1.4-6' }}
                      </p>
                      @if (lastCoord()!.speed) {
                        <p class="info-hint">{{ lastCoord()!.speed }} km/h</p>
                      }
                      <p class="info-hint">{{ lastCoord()!.recordedAt | date:'HH:mm:ss' }}</p>
                    </div>
                  </div>
                }

                <!-- Estado WebSocket -->
                <div class="ws-status" [class.connected]="trackingService.isConnected()">
                  <mat-icon>{{ trackingService.isConnected() ? 'wifi' : 'wifi_off' }}</mat-icon>
                  {{ trackingService.isConnected() ? 'Tiempo real activo' : 'Sin conexión en tiempo real' }}
                </div>
              </mat-card-content>
            </mat-card>
          </div>
        }
      </div>
    </app-nav>
  `,
  styles: [`
    .route-subtitle { color: #666; margin-top: 4px; }
    .tracking-layout { display: grid; grid-template-columns: 1fr 300px; gap: 16px; }
    @media (max-width: 900px) { .tracking-layout { grid-template-columns: 1fr; } }
    .map-card, .info-card { border-radius: 12px !important; }
    .map-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 500px; color: #bbb; gap: 12px; mat-icon { font-size: 64px; width: 64px; height: 64px; } }
    .hint { font-size: 0.8rem; color: #999; }
    .info-item { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 16px; mat-icon { color: #1565c0; margin-top: 2px; } }
    .info-label { color: #888; font-size: 0.75rem; margin: 0; }
    .info-value { font-weight: 500; margin: 2px 0 0; }
    .info-hint { color: #888; font-size: 0.8rem; margin: 2px 0 0; }
    .ws-status { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 8px; background: #ffebee; color: #c62828; font-size: 0.85rem; &.connected { background: #e8f5e9; color: #2e7d32; } }
  `],
})
export class TrackingComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private tripsService = inject(TripsService);
  trackingService = inject(TrackingService);

  trip = signal<Trip | null>(null);
  routePath = signal<google.maps.LatLngLiteral[]>([]);
  currentPosition = signal<google.maps.LatLngLiteral | null>(null);
  mapCenter = signal<google.maps.LatLngLiteral>({ lat: 5.8356, lng: -73.0347 }); // Duitama
  lastCoord = signal<GpsCoordinate | null>(null);
  isLoading = signal(false);
  mapsLoaded = signal(false);
  tripId = '';

  mapOptions: google.maps.MapOptions = { mapTypeId: 'roadmap', disableDefaultUI: false };
  polylineOptions: google.maps.PolylineOptions = { strokeColor: '#1565c0', strokeWeight: 4, strokeOpacity: 0.8 };

  constructor() {
    // Reaccionar a nuevas coordenadas en tiempo real
    effect(() => {
      const coord = this.trackingService.lastCoordinate();
      if (coord) {
        this.lastCoord.set(coord);
        const pos = { lat: Number(coord.latitude), lng: Number(coord.longitude) };
        this.currentPosition.set(pos);
        this.mapCenter.set(pos);
        this.routePath.update((path) => [...path, pos]);
      }
    });
  }

  ngOnInit(): void {
    this.tripId = this.route.snapshot.params['tripId'];

    // Verificar si Google Maps está cargado
    if (typeof google !== 'undefined' && google.maps) {
      this.mapsLoaded.set(true);
    }

    this.isLoading.set(true);
    this.tripsService.getOne(this.tripId).subscribe({
      next: (trip) => {
        this.trip.set(trip);
        this.isLoading.set(false);
        this.loadRoute();
      },
      error: () => this.isLoading.set(false),
    });

    // Conectar WebSocket y unirse al room
    this.trackingService.connect();
    this.trackingService.joinTrip(this.tripId);
  }

  ngOnDestroy(): void {
    this.trackingService.leaveTrip(this.tripId);
  }

  private loadRoute(): void {
    this.tripsService.getRoute(this.tripId).subscribe({
      next: (coords) => {
        const path = coords.map((c) => ({ lat: Number(c.latitude), lng: Number(c.longitude) }));
        this.routePath.set(path);
        if (path.length > 0) {
          const last = path[path.length - 1];
          this.currentPosition.set(last);
          this.mapCenter.set(last);
          this.lastCoord.set(coords[coords.length - 1]);
        }
      },
    });
  }

  getStatusLabel(status: TripStatus): string { return TripStatusLabels[status] ?? status; }
}
