import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Incident } from '../../database/entities/incident.entity';
import { Trip, TripStatus } from '../../database/entities/trip.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class IncidentsService {
  constructor(
    @InjectRepository(Incident)
    private incidentRepository: Repository<Incident>,
    @InjectRepository(Trip)
    private tripRepository: Repository<Trip>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private notificationsService: NotificationsService,
  ) {}

  async create(
    tripId: string,
    companyId: string,
    currentUser: User,
    dto: CreateIncidentDto,
  ): Promise<Incident> {
    const trip = await this.tripRepository.findOne({
      where: { id: tripId, companyId },
    });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');

    if (trip.status !== TripStatus.ON_ROUTE) {
      throw new ForbiddenException('Solo se pueden registrar novedades en viajes en ruta.');
    }

    if (currentUser.role === UserRole.DRIVER && trip.driverId !== currentUser.id) {
      throw new ForbiddenException('Solo el conductor asignado puede registrar novedades.');
    }

    const incident = this.incidentRepository.create({
      tripId,
      reportedById: currentUser.id,
      type: dto.type,
      description: dto.description,
    });
    await this.incidentRepository.save(incident);

    // Notificar al admin de la empresa (RF41)
    const admin = await this.userRepository.findOne({
      where: { companyId, role: UserRole.ADMIN, isActive: true },
    });
    if (admin) {
      await this.notificationsService.notifyIncident(
        trip,
        dto.description,
        dto.type,
        admin.email,
        admin.name,
        admin.id,
      );
    }

    return this.incidentRepository.findOne({
      where: { id: incident.id },
      relations: ['reportedBy'],
    });
  }

  async findByTrip(tripId: string, companyId: string): Promise<Incident[]> {
    // Verificar acceso al viaje
    const trip = await this.tripRepository.findOne({ where: { id: tripId, companyId } });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');

    return this.incidentRepository.find({
      where: { tripId },
      relations: ['reportedBy'],
      order: { reportedAt: 'DESC' },
    });
  }

  async findAll(
    companyId: string,
    filters: { driverId?: string; vehicleId?: string; dateFrom?: string; dateTo?: string },
  ): Promise<Incident[]> {
    const qb = this.incidentRepository
      .createQueryBuilder('incident')
      .innerJoin('incident.trip', 'trip', 'trip.companyId = :companyId', { companyId })
      .leftJoinAndSelect('incident.reportedBy', 'reportedBy')
      .leftJoinAndSelect('incident.trip', 'tripData');

    if (filters.driverId) {
      qb.andWhere('trip.driverId = :driverId', { driverId: filters.driverId });
    }
    if (filters.vehicleId) {
      qb.andWhere('trip.vehicleId = :vehicleId', { vehicleId: filters.vehicleId });
    }
    if (filters.dateFrom) {
      qb.andWhere('incident.reportedAt >= :dateFrom', { dateFrom: filters.dateFrom });
    }
    if (filters.dateTo) {
      qb.andWhere('incident.reportedAt <= :dateTo', { dateTo: filters.dateTo });
    }

    return qb.orderBy('incident.reportedAt', 'DESC').getMany();
  }
}
