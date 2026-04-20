import { IsString, IsNumber, IsNotEmpty, Length, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateVehicleDto {
  @ApiProperty({ example: 'ABC123' })
  @IsString()
  @IsNotEmpty({ message: 'La placa es requerida.' })
  @Length(5, 10, { message: 'La placa debe tener entre 5 y 10 caracteres.' })
  plate: string;

  @ApiProperty({ example: 'Camión de carga' })
  @IsString()
  @IsNotEmpty({ message: 'El tipo de vehículo es requerido.' })
  @Length(2, 50)
  type: string;

  @ApiProperty({ example: 10000, description: 'Capacidad en kg' })
  @Type(() => Number)
  @IsNumber({}, { message: 'La capacidad debe ser un número.' })
  @Min(1, { message: 'La capacidad debe ser mayor a 0.' })
  capacity: number;
}
