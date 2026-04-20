import { IsEmail, IsString, Length, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCompanyDto {
  @ApiProperty({ example: 'Transportes Boyacá SAS' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la empresa es requerido.' })
  @Length(2, 150)
  name: string;

  @ApiProperty({ example: '900123456-1' })
  @IsString()
  @IsNotEmpty({ message: 'El NIT es requerido.' })
  @Length(5, 20)
  nit: string;

  @ApiProperty({ example: 'contacto@transportesboyaca.com' })
  @IsEmail({}, { message: 'El correo de contacto no es válido.' })
  contactEmail: string;

  // Datos del primer admin
  @ApiProperty({ example: 'Carlos Administrador' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del administrador es requerido.' })
  adminName: string;

  @ApiProperty({ example: 'admin@transportesboyaca.com' })
  @IsEmail({}, { message: 'El correo del administrador no es válido.' })
  adminEmail: string;

  @ApiProperty({ example: 'Admin2026!' })
  @IsString()
  @Length(8, 100, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  adminPassword: string;
}
