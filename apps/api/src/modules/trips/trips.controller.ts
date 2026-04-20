import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { TripsService } from './trips.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripStatusDto } from './dto/update-trip-status.dto';
import { CreateViaticDto } from './dto/create-viatic.dto';
import { TripStatus } from '../../database/entities/trip.entity';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { User, UserRole } from '../../database/entities/user.entity';

@ApiTags('Viajes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear viaje (RF10)' })
  create(@CurrentTenant() companyId: string, @Body() dto: CreateTripDto) {
    return this.tripsService.create(companyId, dto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Consultar viajes con filtros (RF12)' })
  @ApiQuery({ name: 'status', required: false, enum: TripStatus })
  @ApiQuery({ name: 'driverId', required: false })
  @ApiQuery({ name: 'vehicleId', required: false })
  @ApiQuery({ name: 'clientId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  findAll(
    @CurrentTenant() companyId: string,
    @Query('status') status?: TripStatus,
    @Query('driverId') driverId?: string,
    @Query('vehicleId') vehicleId?: string,
    @Query('clientId') clientId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.tripsService.findAll(companyId, {
      status,
      driverId,
      vehicleId,
      clientId,
      dateFrom,
      dateTo,
    });
  }

  @Get('my-trips')
  @UseGuards(RolesGuard)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Viajes del conductor autenticado (RF17)' })
  getMyTrips(@CurrentUser() user: User, @CurrentTenant() companyId: string) {
    return this.tripsService.getMyTrips(user.id, companyId);
  }

  @Get('my-shipments')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CLIENT)
  @ApiOperation({ summary: 'Envíos del cliente autenticado (RF18)' })
  getMyShipments(@CurrentUser() user: User, @CurrentTenant() companyId: string) {
    return this.tripsService.getMyShipments(user.id, companyId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle del viaje' })
  findOne(@Param('id') id: string, @CurrentTenant() companyId: string) {
    return this.tripsService.findOne(id, companyId);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Editar viaje programado (RF14)' })
  update(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body() dto: CreateTripDto,
  ) {
    return this.tripsService.update(id, companyId, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado del viaje (RF13)' })
  updateStatus(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body() dto: UpdateTripStatusDto,
    @CurrentUser() user: User,
  ) {
    return this.tripsService.updateStatus(id, companyId, dto, user);
  }

  @Post(':id/viatics')
  @UseGuards(RolesGuard)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Registrar viático (RF26)' })
  addViatic(
    @Param('id') tripId: string,
    @CurrentTenant() companyId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateViaticDto,
  ) {
    return this.tripsService.addViatic(tripId, companyId, user.id, dto);
  }
}
