import { Controller, Get, Post, Put, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CreateMaintenanceDto } from './dto/create-maintenance.dto';
import { VehicleStatus } from '../../database/entities/vehicle.entity';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { UserRole } from '../../database/entities/user.entity';

@ApiTags('Vehículos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar vehículo (RF27)' })
  create(@CurrentTenant() companyId: string, @Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(companyId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar vehículos (RF32)' })
  findAll(@CurrentTenant() companyId: string) {
    return this.vehiclesService.findAll(companyId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar vehículo (RF28)' })
  update(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body() dto: CreateVehicleDto,
  ) {
    return this.vehiclesService.update(id, companyId, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado del vehículo (RF29)' })
  setStatus(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body('status') status: VehicleStatus,
  ) {
    return this.vehiclesService.setStatus(id, companyId, status);
  }

  @Post(':id/maintenances')
  @ApiOperation({ summary: 'Registrar mantenimiento (RF30)' })
  createMaintenance(
    @Param('id') vehicleId: string,
    @CurrentTenant() companyId: string,
    @Body() dto: CreateMaintenanceDto,
  ) {
    return this.vehiclesService.createMaintenance(vehicleId, companyId, dto);
  }

  @Get(':id/maintenances')
  @ApiOperation({ summary: 'Historial de mantenimientos (RF31)' })
  getMaintenances(
    @Param('id') vehicleId: string,
    @CurrentTenant() companyId: string,
  ) {
    return this.vehiclesService.getMaintenances(vehicleId, companyId);
  }
}
