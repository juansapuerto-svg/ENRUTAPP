import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GpsCoordinate } from '../../database/entities/gps-coordinate.entity';
import { Trip, TripStatus } from '../../database/entities/trip.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { TrackingGateway } from './tracking.gateway';

export class AddCoordinateDto {
  latitude: number;
  longitude: number;
  speed?: number;
}

@Injectable()
export class TrackingService {
  constructor(
    @InjectRepository(GpsCoordinate)
    private coordinateRepository: Repository<GpsCoordinate>,
    @InjectRepository(Trip)
    private tripRepository: Repository<Trip>,
    private trackingGateway: TrackingGateway,
  ) {}

  async addCoordinate(
    tripId: string,
    companyId: string,
    currentUser: User,
    dto: AddCoordinateDto,
  ): Promise<GpsCoordinate> {
    const trip = await this.tripRepository.findOne({
      where: { id: tripId, companyId },
    });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');

    if (trip.status !== TripStatus.ON_ROUTE) {
      throw new ForbiddenException('Solo se puede registrar ubicación en viajes en ruta.');
    }

    // Conductor solo puede registrar su propio viaje
    if (currentUser.role === UserRole.DRIVER && trip.driverId !== currentUser.id) {
      throw new ForbiddenException('No tiene permiso para actualizar este viaje.');
    }

    const coordinate = this.coordinateRepository.create({
      tripId,
      latitude: dto.latitude,
      longitude: dto.longitude,
      speed: dto.speed,
    });
    await this.coordinateRepository.save(coordinate);

    // Emitir vía WebSocket a todos los que escuchan este viaje
    this.trackingGateway.emitLocation(tripId, coordinate);

    return coordinate;
  }

  async getLatestCoordinate(tripId: string, companyId: string): Promise<GpsCoordinate> {
    // Verificar que el viaje pertenece al tenant
    const trip = await this.tripRepository.findOne({ where: { id: tripId, companyId } });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');

    const coordinate = await this.coordinateRepository.findOne({
      where: { tripId },
      order: { recordedAt: 'DESC' },
    });
    if (!coordinate) throw new NotFoundException('No se encontraron coordenadas para este viaje.');
    return coordinate;
  }

  async getRoute(tripId: string, companyId: string): Promise<GpsCoordinate[]> {
    const trip = await this.tripRepository.findOne({ where: { id: tripId, companyId } });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');

    return this.coordinateRepository.find({
      where: { tripId },
      order: { recordedAt: 'ASC' },
    });
  }
}
