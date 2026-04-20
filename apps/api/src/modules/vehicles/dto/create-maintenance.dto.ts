import { IsEnum, IsString, IsNumber, IsDateString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { MaintenanceType } from '../../../database/entities/maintenance.entity';

export class CreateMaintenanceDto {
  @ApiProperty({ enum: MaintenanceType, example: MaintenanceType.PREVENTIVE })
  @IsEnum(MaintenanceType, { message: 'Tipo de mantenimiento inválido.' })
  type: MaintenanceType;

  @ApiProperty({ example: 'Cambio de aceite y filtros' })
  @IsString()
  description: string;

  @ApiProperty({ example: 250000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  cost: number;

  @ApiProperty({ example: '2026-04-16' })
  @IsDateString({}, { message: 'La fecha no es válida. Use el formato AAAA-MM-DD.' })
  date: string;
}
