import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vehicle, VehicleStatus } from '../../database/entities/vehicle.entity';
import { Maintenance } from '../../database/entities/maintenance.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private vehicleRepository: Repository<Vehicle>,
    @InjectRepository(Maintenance)
    private maintenanceRepository: Repository<Maintenance>,
  ) {}

  async create(companyId: string, dto: CreateVehicleDto): Promise<Vehicle> {
    const existing = await this.vehicleRepository.findOne({
      where: { plate: dto.plate.toUpperCase() },
    });
    if (existing) throw new ConflictException('Ya existe un vehículo con esa placa.');

    const vehicle = this.vehicleRepository.create({
      companyId,
      plate: dto.plate.toUpperCase(),
      type: dto.type,
      capacity: dto.capacity,
    });
    return this.vehicleRepository.save(vehicle);
  }

  async update(id: string, companyId: string, dto: Partial<CreateVehicleDto>): Promise<Vehicle> {
    const vehicle = await this.findOne(id, companyId);
    Object.assign(vehicle, dto);
    if (dto.plate) vehicle.plate = dto.plate.toUpperCase();
    return this.vehicleRepository.save(vehicle);
  }

  async setStatus(id: string, companyId: string, status: VehicleStatus): Promise<Vehicle> {
    const vehicle = await this.findOne(id, companyId);
    vehicle.status = status;
    return this.vehicleRepository.save(vehicle);
  }

  async findAll(companyId: string): Promise<Vehicle[]> {
    return this.vehicleRepository.find({
      where: { companyId },
      order: { plate: 'ASC' },
    });
  }

  async findOne(id: string, companyId: string): Promise<Vehicle> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id, companyId },
    });
    if (!vehicle) throw new NotFoundException('Vehículo no encontrado.');
    return vehicle;
  }

  // Mantenimientos (RF30, RF31)
  async createMaintenance(
    vehicleId: string,
    companyId: string,
    dto: CreateMaintenanceDto,
  ): Promise<Maintenance> {
    await this.findOne(vehicleId, companyId); // valida que pertenece al tenant
    const maintenance = this.maintenanceRepository.create({
      vehicleId,
      type: dto.type,
      description: dto.description,
      cost: dto.cost,
      date: dto.date as any,
    });
    return this.maintenanceRepository.save(maintenance);
  }

  async getMaintenances(vehicleId: string, companyId: string): Promise<Maintenance[]> {
    await this.findOne(vehicleId, companyId);
    return this.maintenanceRepository.find({
      where: { vehicleId },
      order: { date: 'DESC' },
    });
  }
}
