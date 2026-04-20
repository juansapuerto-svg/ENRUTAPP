import { User } from './user.model';
import { Vehicle } from './vehicle.model';

export enum TripStatus {
  SCHEDULED = 'scheduled',
  ON_ROUTE = 'on_route',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

export const TripStatusLabels: Record<TripStatus, string> = {
  [TripStatus.SCHEDULED]: 'Programado',
  [TripStatus.ON_ROUTE]: 'En ruta',
  [TripStatus.DELIVERED]: 'Entregado',
  [TripStatus.CANCELLED]: 'Cancelado',
};

export const TripStatusColors: Record<TripStatus, string> = {
  [TripStatus.SCHEDULED]: '#1976d2',
  [TripStatus.ON_ROUTE]: '#f57c00',
  [TripStatus.DELIVERED]: '#388e3c',
  [TripStatus.CANCELLED]: '#d32f2f',
};

export interface Trip {
  id: string;
  companyId: string;
  driverId: string;
  driver?: User;
  vehicleId: string;
  vehicle?: Vehicle;
  clientId: string;
  client?: User;
  origin: string;
  destination: string;
  scheduledAt: string;
  status: TripStatus;
  cancellationReason?: string;
  incidents?: any[];
  viatics?: Viatic[];
  createdAt: string;
  updatedAt: string;
}

export interface GpsCoordinate {
  id: string;
  tripId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  recordedAt: string;
}

export interface Viatic {
  id: string;
  tripId: string;
  driverId: string;
  amount: number;
  concept: string;
  createdAt: string;
}
