import { Injectable, signal } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { GpsCoordinate } from '../models';

@Injectable({ providedIn: 'root' })
export class TrackingService {
  private socket: Socket | null = null;
  readonly lastCoordinate = signal<GpsCoordinate | null>(null);
  readonly isConnected = signal<boolean>(false);

  connect(): void {
    if (this.socket?.connected) return;
    this.socket = io(`${environment.wsUrl}/tracking`, {
      transports: ['websocket'],
      autoConnect: true,
    });
    this.socket.on('connect', () => {
      this.isConnected.set(true);
    });
    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });
  }

  joinTrip(tripId: string): void {
    this.socket?.emit('join:trip', tripId);
    this.socket?.on('location:updated', (coord: GpsCoordinate) => {
      this.lastCoordinate.set(coord);
    });
  }

  leaveTrip(tripId: string): void {
    this.socket?.emit('leave:trip', tripId);
    this.socket?.off('location:updated');
    this.lastCoordinate.set(null);
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.isConnected.set(false);
  }
}
