import { IsNumber, IsString, IsNotEmpty, Min, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateViaticDto {
  @ApiProperty({ example: 80000, description: 'Monto en COP' })
  @Type(() => Number)
  @IsNumber()
  @Min(1, { message: 'El monto debe ser mayor a 0.' })
  amount: number;

  @ApiProperty({ example: 'Peaje Tuta - Sogamoso' })
  @IsString()
  @IsNotEmpty({ message: 'El concepto es requerido.' })
  @Length(3, 200)
  concept: string;
}
