import { IsEnum, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IncidentType } from '../../../database/entities/incident.entity';

export class CreateIncidentDto {
  @ApiProperty({ enum: IncidentType, example: IncidentType.DELAY })
  @IsEnum(IncidentType, { message: 'Tipo de novedad inválido.' })
  type: IncidentType;

  @ApiProperty({ example: 'Hay un derrumbe en la vía Duitama-Bogotá, tomando vía alterna.' })
  @IsString()
  @IsNotEmpty({ message: 'La descripción es requerida.' })
  description: string;
}
