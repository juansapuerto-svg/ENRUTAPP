import { IsString, IsUUID, IsDateString, IsNotEmpty, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTripDto {
  @ApiProperty({ example: 'uuid-del-conductor' })
  @IsUUID('4', { message: 'El ID del conductor no es válido.' })
  driverId: string;

  @ApiProperty({ example: 'uuid-del-vehiculo' })
  @IsUUID('4', { message: 'El ID del vehículo no es válido.' })
  vehicleId: string;

  @ApiProperty({ example: 'uuid-del-cliente' })
  @IsUUID('4', { message: 'El ID del cliente no es válido.' })
  clientId: string;

  @ApiProperty({ example: 'Duitama, Boyacá' })
  @IsString()
  @IsNotEmpty({ message: 'El origen es requerido.' })
  @Length(3, 200)
  origin: string;

  @ApiProperty({ example: 'Bogotá D.C.' })
  @IsString()
  @IsNotEmpty({ message: 'El destino es requerido.' })
  @Length(3, 200)
  destination: string;

  @ApiProperty({ example: '2026-04-20T08:00:00.000Z' })
  @IsDateString({}, { message: 'La fecha programada no es válida.' })
  scheduledAt: string;
}
