import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../database/entities/user.entity';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(companyId: string, dto: CreateClientDto): Promise<Partial<User>> {
    const existing = await this.userRepository.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) throw new ConflictException('El correo ya está en uso.');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const client = this.userRepository.create({
      companyId,
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: UserRole.CLIENT,
      phone: dto.phone,
    });
    await this.userRepository.save(client);
    const { passwordHash: _ph, ...response } = client;
    return response;
  }

  async update(id: string, companyId: string, dto: Partial<CreateClientDto>): Promise<Partial<User>> {
    const client = await this.findOne(id, companyId);
    const updateData: Partial<User> = {};
    if (dto.name) updateData.name = dto.name;
    if (dto.phone) updateData.phone = dto.phone;
    await this.userRepository.update(id, updateData);
    const { passwordHash: _ph, ...response } = { ...client, ...updateData };
    return response;
  }

  async findAll(companyId: string): Promise<Partial<User>[]> {
    const clients = await this.userRepository.find({
      where: { companyId, role: UserRole.CLIENT },
      order: { name: 'ASC' },
    });
    return clients.map(({ passwordHash, ...c }) => c);
  }

  async findOne(id: string, companyId: string): Promise<User> {
    const client = await this.userRepository.findOne({
      where: { id, companyId, role: UserRole.CLIENT },
    });
    if (!client) throw new NotFoundException('Cliente no encontrado.');
    return client;
  }
}
