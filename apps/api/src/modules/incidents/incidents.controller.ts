import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { IncidentsService } from './incidents.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { User, UserRole } from '../../database/entities/user.entity';

@ApiTags('Novedades (Incidents)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('trips')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Post(':id/incidents')
  @UseGuards(RolesGuard)
  @Roles(UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Registrar novedad en un viaje (RF36)' })
  create(
    @Param('id') tripId: string,
    @CurrentTenant() companyId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateIncidentDto,
  ) {
    return this.incidentsService.create(tripId, companyId, user, dto);
  }

  @Get(':id/incidents')
  @ApiOperation({ summary: 'Consultar novedades de un viaje (RF37)' })
  findByTrip(@Param('id') tripId: string, @CurrentTenant() companyId: string) {
    return this.incidentsService.findByTrip(tripId, companyId);
  }
}

// Controlador adicional para historial global
import { Controller as C2 } from '@nestjs/common';

@ApiTags('Novedades (Incidents)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@C2('incidents')
export class IncidentsHistoryController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  @ApiOperation({ summary: 'Historial de novedades con filtros (RF38)' })
  @ApiQuery({ name: 'driverId', required: false })
  @ApiQuery({ name: 'vehicleId', required: false })
  @ApiQuery({ name: 'dateFrom', required: false })
  @ApiQuery({ name: 'dateTo', required: false })
  findAll(
    @CurrentTenant() companyId: string,
    @Query('driverId') driverId?: string,
    @Query('vehicleId') vehicleId?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.incidentsService.findAll(companyId, { driverId, vehicleId, dateFrom, dateTo });
  }
}
