import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CreateAdminDto } from './dto/create-admin.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/entities/user.entity';

@ApiTags('Superadmin — Empresas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPERADMIN)
@Controller('superadmin/companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @ApiOperation({ summary: '[Superadmin] Listar todas las empresas' })
  findAll() {
    return this.companiesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '[Superadmin] Obtener empresa por ID' })
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: '[Superadmin] Crear empresa con primer admin (RF-SA01)' })
  createCompany(@Body() dto: CreateCompanyDto) {
    return this.companiesService.createCompany(dto);
  }

  @Post(':id/admins')
  @ApiOperation({ summary: '[Superadmin] Crear admin adicional (RF-SA02)' })
  createAdmin(@Param('id') id: string, @Body() dto: CreateAdminDto) {
    return this.companiesService.createAdmin(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: '[Superadmin] Activar/desactivar empresa (RF-SA03)' })
  setStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.companiesService.setCompanyStatus(id, isActive);
  }
}
