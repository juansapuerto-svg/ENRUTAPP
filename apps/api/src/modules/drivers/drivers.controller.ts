import { Controller, Get, Post, Put, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { UserRole } from '../../database/entities/user.entity';

@ApiTags('Conductores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar conductor (RF23)' })
  create(@CurrentTenant() companyId: string, @Body() dto: CreateDriverDto) {
    return this.driversService.create(companyId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar conductores (RF25)' })
  findAll(@CurrentTenant() companyId: string) {
    return this.driversService.findAll(companyId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar conductor (RF24)' })
  update(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body() dto: UpdateDriverDto,
  ) {
    return this.driversService.update(id, companyId, dto);
  }
}
