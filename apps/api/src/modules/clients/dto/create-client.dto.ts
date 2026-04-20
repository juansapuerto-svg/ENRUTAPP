import { IsEmail, IsString, IsOptional, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateClientDto {
  @ApiProperty({ example: 'Empresa Importadora SAS' })
  @IsString()
  @Length(2, 150, { message: 'El nombre debe tener entre 2 y 150 caracteres.' })
  name: string;

  @ApiProperty({ example: 'cliente@empresa.com' })
  @IsEmail({}, { message: 'El correo no es válido.' })
  email: string;

  @ApiProperty({ example: 'Client2026!' })
  @IsString()
  @Length(8, 100, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  password: string;

  @ApiPropertyOptional({ example: '3209876543' })
  @IsOptional()
  @IsString()
  phone?: string;
}
