import { IsEmail, IsString, IsOptional, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDriverDto {
  @ApiProperty({ example: 'Pedro Ramírez' })
  @IsString()
  @Length(2, 150, { message: 'El nombre debe tener entre 2 y 150 caracteres.' })
  name: string;

  @ApiProperty({ example: 'conductor@transportesboyaca.com' })
  @IsEmail({}, { message: 'El correo no es válido.' })
  email: string;

  @ApiProperty({ example: 'Driver2026!' })
  @IsString()
  @Length(8, 100, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  password: string;

  @ApiPropertyOptional({ example: '3157654321' })
  @IsOptional()
  @IsString()
  phone?: string;
}
