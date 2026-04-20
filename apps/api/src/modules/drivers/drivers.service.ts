import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../database/entities/user.entity';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto } from './dto/update-driver.dto';

@Injectable()
export class DriversService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(companyId: string, dto: CreateDriverDto): Promise<Partial<User>> {
    const existing = await this.userRepository.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) throw new ConflictException('El correo ya está en uso.');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const driver = this.userRepository.create({
      companyId,
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      role: UserRole.DRIVER,
      phone: dto.phone,
    });
    await this.userRepository.save(driver);
    const { passwordHash: _ph, ...response } = driver;
    return response;
  }

  async update(id: string, companyId: string, dto: UpdateDriverDto): Promise<Partial<User>> {
    const driver = await this.findOneDriver(id, companyId);
    await this.userRepository.update(id, dto);
    const { passwordHash: _ph, ...response } = { ...driver, ...dto };
    return response;
  }

  async findAll(companyId: string): Promise<Partial<User>[]> {
    const drivers = await this.userRepository.find({
      where: { companyId, role: UserRole.DRIVER },
      order: { name: 'ASC' },
    });
    return drivers.map(({ passwordHash, ...d }) => d);
  }

  async findOneDriver(id: string, companyId: string): Promise<User> {
    const driver = await this.userRepository.findOne({
      where: { id, companyId, role: UserRole.DRIVER },
    });
    if (!driver) throw new NotFoundException('Conductor no encontrado.');
    return driver;
  }
}
