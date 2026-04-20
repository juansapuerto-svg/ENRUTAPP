import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TripStatus } from '../../../database/entities/trip.entity';

export class UpdateTripStatusDto {
  @ApiProperty({ enum: TripStatus, example: TripStatus.ON_ROUTE })
  @IsEnum(TripStatus, { message: 'Estado de viaje inválido.' })
  status: TripStatus;

  @ApiPropertyOptional({ example: 'Cliente canceló el pedido' })
  @IsOptional()
  @IsString()
  cancellationReason?: string;
}
