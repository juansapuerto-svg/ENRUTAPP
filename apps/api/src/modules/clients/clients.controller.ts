import { Controller, Get, Post, Put, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { UserRole } from '../../database/entities/user.entity';

@ApiTags('Clientes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar cliente (RF33)' })
  create(@CurrentTenant() companyId: string, @Body() dto: CreateClientDto) {
    return this.clientsService.create(companyId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar clientes (RF35)' })
  findAll(@CurrentTenant() companyId: string) {
    return this.clientsService.findAll(companyId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar cliente (RF34)' })
  update(
    @Param('id') id: string,
    @CurrentTenant() companyId: string,
    @Body() dto: CreateClientDto,
  ) {
    return this.clientsService.update(id, companyId, dto);
  }
}
