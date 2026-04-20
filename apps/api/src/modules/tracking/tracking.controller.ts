import { Controller, Post, Get, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { TrackingService } from './tracking.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { User } from '../../database/entities/user.entity';

class AddCoordinateDto {
  @ApiProperty({ example: 5.82755 })
  @Type(() => Number)
  @IsNumber()
  latitude: number;

  @ApiProperty({ example: -73.03497 })
  @Type(() => Number)
  @IsNumber()
  longitude: number;

  @ApiPropertyOptional({ example: 60.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  speed?: number;
}

@ApiTags('Tracking GPS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard)
@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post(':tripId/coordinate')
  @ApiOperation({ summary: 'Registrar coordenada GPS (RF19)' })
  addCoordinate(
    @Param('tripId') tripId: string,
    @CurrentTenant() companyId: string,
    @CurrentUser() user: User,
    @Body() dto: AddCoordinateDto,
  ) {
    return this.trackingService.addCoordinate(tripId, companyId, user, dto);
  }

  @Get(':tripId/latest')
  @ApiOperation({ summary: 'Última ubicación del viaje (RF20)' })
  getLatest(
    @Param('tripId') tripId: string,
    @CurrentTenant() companyId: string,
  ) {
    return this.trackingService.getLatestCoordinate(tripId, companyId);
  }

  @Get(':tripId/route')
  @ApiOperation({ summary: 'Ruta recorrida completa (RF22)' })
  getRoute(
    @Param('tripId') tripId: string,
    @CurrentTenant() companyId: string,
  ) {
    return this.trackingService.getRoute(tripId, companyId);
  }
}
