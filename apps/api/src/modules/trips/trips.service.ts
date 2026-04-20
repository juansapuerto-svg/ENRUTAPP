import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Trip, TripStatus } from '../../database/entities/trip.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { Vehicle, VehicleStatus } from '../../database/entities/vehicle.entity';
import { Viatic } from '../../database/entities/viatic.entity';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripStatusDto } from './dto/update-trip-status.dto';
import { CreateViaticDto } from './dto/create-viatic.dto';
import { TripStatusService } from './trip-status.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TripsService {
  constructor(
    @InjectRepository(Trip)
    private tripRepository: Repository<Trip>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
    @InjectRepository(Viatic)
    private viaticRepository: Repository<Viatic>,
    private tripStatusService: TripStatusService,
    private notificationsService: NotificationsService,
  ) {}

  async create(companyId: string, dto: CreateTripDto): Promise<Trip> {
    // Validar conductor
    const driver = await this.userRepository.findOne({
      where: { id: dto.driverId, companyId, role: UserRole.DRIVER },
    });
    if (!driver) throw new NotFoundException('Conductor no encontrado en su empresa.');

    // Validar vehículo
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: dto.vehicleId, companyId },
    });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado en su empresa.');
    if (vehicle.status !== VehicleStatus.AVAILABLE) {
      throw new BadRequestException(
        `El vehículo con placa ${vehicle.plate} no está disponible (estado actual: ${vehicle.status}).`,
      );
    }

    // Validar cliente
    const client = await this.userRepository.findOne({
      where: { id: dto.clientId, companyId, role: UserRole.CLIENT },
    });
    if (!client) throw new NotFoundException('Cliente no encontrado en su empresa.');

    const trip = this.tripRepository.create({
      companyId,
      driverId: dto.driverId,
      vehicleId: dto.vehicleId,
      clientId: dto.clientId,
      origin: dto.origin,
      destination: dto.destination,
      scheduledAt: new Date(dto.scheduledAt),
      status: TripStatus.SCHEDULED,
    });
    await this.tripRepository.save(trip);

    // Cambiar vehículo a on_route
    await this.vehicleRepository.update(vehicle.id, { status: VehicleStatus.ON_ROUTE });

    // Notificar conductor asignado (RF42)
    trip.origin = dto.origin;
    trip.destination = dto.destination;
    await this.notificationsService.notifyTripAssigned(driver, trip);

    return this.findOne(trip.id, companyId);
  }

  async findAll(
    companyId: string,
    filters: {
      status?: TripStatus;
      driverId?: string;
      vehicleId?: string;
      clientId?: string;
      dateFrom?: string;
      dateTo?: string;
    } = {},
  ): Promise<Trip[]> {
    const qb = this.tripRepository
      .createQueryBuilder('trip')
      .leftJoinAndSelect('trip.driver', 'driver')
      .leftJoinAndSelect('trip.vehicle', 'vehicle')
      .leftJoinAndSelect('trip.client', 'client')
      .where('trip.companyId = :companyId', { companyId });

    if (filters.status) qb.andWhere('trip.status = :status', { status: filters.status });
    if (filters.driverId) qb.andWhere('trip.driverId = :driverId', { driverId: filters.driverId });
    if (filters.vehicleId) qb.andWhere('trip.vehicleId = :vehicleId', { vehicleId: filters.vehicleId });
    if (filters.clientId) qb.andWhere('trip.clientId = :clientId', { clientId: filters.clientId });
    if (filters.dateFrom) qb.andWhere('trip.scheduledAt >= :dateFrom', { dateFrom: filters.dateFrom });
    if (filters.dateTo) qb.andWhere('trip.scheduledAt <= :dateTo', { dateTo: filters.dateTo });

    return qb.orderBy('trip.scheduledAt', 'DESC').getMany();
  }

  async findOne(id: string, companyId: string): Promise<Trip> {
    const trip = await this.tripRepository.findOne({
      where: { id, companyId },
      relations: ['driver', 'vehicle', 'client', 'incidents', 'viatics'],
    });
    if (!trip) throw new NotFoundException('Viaje no encontrado.');
    return trip;
  }

  async updateStatus(
    id: string,
    companyId: string,
    dto: UpdateTripStatusDto,
    currentUser: User,
  ): Promise<Trip> {
    const trip = await this.findOne(id, companyId);

    // Solo el conductor asignado o el admin pueden cambiar estado
    if (
      currentUser.role === UserRole.DRIVER &&
      trip.driverId !== currentUser.id
    ) {
      throw new ForbiddenException('Solo el conductor asignado puede cambiar el estado de este viaje.');
    }

    this.tripStatusService.validateTransition(trip.status, dto.status);

    if (dto.status === TripStatus.CANCELLED) {
      if (!dto.cancellationReason) {
        throw new BadRequestException('El motivo de cancelación es requerido.');
      }
      trip.cancellationReason = dto.cancellationReason;
      // Liberar vehículo
      await this.vehicleRepository.update(trip.vehicleId, { status: VehicleStatus.AVAILABLE });
    }

    if (dto.status === TripStatus.ON_ROUTE) {
      // Notificar cliente (RF39)
      await this.notificationsService.notifyTripStarted(trip);
    }

    if (dto.status === TripStatus.DELIVERED) {
      // Liberar vehículo
      await this.vehicleRepository.update(trip.vehicleId, { status: VehicleStatus.AVAILABLE });
      // Notificar cliente + admin (RF40)
      const admin = await this.userRepository.findOne({
        where: { companyId, role: UserRole.ADMIN, isActive: true },
      });
      if (admin) {
        await this.notificationsService.notifyTripDelivered(trip, admin.email, admin.name, admin.id);
      }
    }

    trip.status = dto.status;
    return this.tripRepository.save(trip);
  }

  async update(id: string, companyId: string, dto: Partial<CreateTripDto>): Promise<Trip> {
    const trip = await this.findOne(id, companyId);
    if (trip.status !== TripStatus.SCHEDULED) {
      throw new BadRequestException('Solo se pueden editar viajes en estado Programado.');
    }
    Object.assign(trip, dto);
    if (dto.scheduledAt) trip.scheduledAt = new Date(dto.scheduledAt);
    return this.tripRepository.save(trip);
  }

  async getMyTrips(driverId: string, companyId: string): Promise<Trip[]> {
    return this.tripRepository.find({
      where: { driverId, companyId },
      relations: ['vehicle', 'client'],
      order: { scheduledAt: 'DESC' },
    });
  }

  async getMyShipments(clientId: string, companyId: string): Promise<Trip[]> {
    return this.tripRepository.find({
      where: { clientId, companyId },
      relations: ['driver', 'vehicle'],
      order: { scheduledAt: 'DESC' },
    });
  }

  // Viáticos (RF26)
  async addViatic(
    tripId: string,
    companyId: string,
    driverId: string,
    dto: CreateViaticDto,
  ): Promise<Viatic> {
    const trip = await this.findOne(tripId, companyId);
    if (trip.driverId !== driverId) {
      throw new ForbiddenException('Solo el conductor asignado puede registrar viáticos.');
    }
    const viatic = this.viaticRepository.create({
      tripId,
      driverId,
      amount: dto.amount,
      concept: dto.concept,
    });
    return this.viaticRepository.save(viatic);
  }
}
