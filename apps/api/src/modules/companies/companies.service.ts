import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Company } from '../../database/entities/company.entity';
import { User, UserRole } from '../../database/entities/user.entity';
import { CreateCompanyDto } from './dto/create-company.dto';
import { CreateAdminDto } from './dto/create-admin.dto';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private companyRepository: Repository<Company>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async createCompany(dto: CreateCompanyDto): Promise<{ company: Company; admin: Partial<User> }> {
    // Verificar NIT único
    const existingNit = await this.companyRepository.findOne({ where: { nit: dto.nit } });
    if (existingNit) throw new ConflictException('Ya existe una empresa con ese NIT.');

    // Verificar email admin único
    const existingEmail = await this.userRepository.findOne({ where: { email: dto.adminEmail.toLowerCase() } });
    if (existingEmail) throw new ConflictException('El correo del administrador ya está en uso.');

    const company = this.companyRepository.create({
      name: dto.name,
      nit: dto.nit,
      contactEmail: dto.contactEmail.toLowerCase(),
    });
    await this.companyRepository.save(company);

    const passwordHash = await bcrypt.hash(dto.adminPassword, 12);
    const admin = this.userRepository.create({
      companyId: company.id,
      name: dto.adminName,
      email: dto.adminEmail.toLowerCase(),
      passwordHash,
      role: UserRole.ADMIN,
    });
    await this.userRepository.save(admin);

    const { passwordHash: _ph, ...adminResponse } = admin;
    return { company, admin: adminResponse };
  }

  async createAdmin(companyId: string, dto: CreateAdminDto): Promise<Partial<User>> {
    const company = await this.companyRepository.findOne({ where: { id: companyId } });
    if (!company) throw new NotFoundException('Empresa no encontrada.');

    const existingEmail = await this.userRepository.findOne({ where: { email: dto.email.toLowerCase() } });
    if (existingEmail) throw new ConflictException('El correo ya está en uso.');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const admin = this.userRepository.create({
      companyId,
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: UserRole.ADMIN,
      phone: dto.phone,
    });
    await this.userRepository.save(admin);

    const { passwordHash: _ph, ...adminResponse } = admin;
    return adminResponse;
  }

  async setCompanyStatus(id: string, isActive: boolean): Promise<Company> {
    const company = await this.companyRepository.findOne({ where: { id } });
    if (!company) throw new NotFoundException('Empresa no encontrada.');
    company.isActive = isActive;
    return this.companyRepository.save(company);
  }

  async findAll(): Promise<Company[]> {
    return this.companyRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Company> {
    const company = await this.companyRepository.findOne({ where: { id } });
    if (!company) throw new NotFoundException('Empresa no encontrada.');
    return company;
  }
}
