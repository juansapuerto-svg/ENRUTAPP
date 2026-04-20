import { Injectable, BadRequestException } from '@nestjs/common';
import { TripStatus } from '../../database/entities/trip.entity';

const VALID_TRANSITIONS: Record<TripStatus, TripStatus[]> = {
  [TripStatus.SCHEDULED]: [TripStatus.ON_ROUTE, TripStatus.CANCELLED],
  [TripStatus.ON_ROUTE]: [TripStatus.DELIVERED],
  [TripStatus.DELIVERED]: [],
  [TripStatus.CANCELLED]: [],
};

const STATUS_LABELS: Record<TripStatus, string> = {
  [TripStatus.SCHEDULED]: 'Programado',
  [TripStatus.ON_ROUTE]: 'En ruta',
  [TripStatus.DELIVERED]: 'Entregado',
  [TripStatus.CANCELLED]: 'Cancelado',
};

@Injectable()
export class TripStatusService {
  validateTransition(current: TripStatus, next: TripStatus): void {
    const allowed = VALID_TRANSITIONS[current];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `No se puede cambiar el estado de "${STATUS_LABELS[current]}" a "${STATUS_LABELS[next]}". ` +
          `Transiciones válidas: ${allowed.map((s) => STATUS_LABELS[s]).join(', ') || 'ninguna'}.`,
      );
    }
  }

  getValidTransitions(current: TripStatus): TripStatus[] {
    return VALID_TRANSITIONS[current];
  }
}
