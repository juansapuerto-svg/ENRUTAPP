import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<Partial<User>> {
    await this.userRepository.update(userId, dto);
    const user = await this.userRepository.findOne({ where: { id: userId } });
    const { passwordHash, ...userResponse } = user;
    return userResponse;
  }

  async setUserStatus(
    targetUserId: string,
    isActive: boolean,
    companyId: string,
  ): Promise<Partial<User>> {
    const user = await this.userRepository.findOne({
      where: { id: targetUserId, companyId },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado en su empresa.');

    await this.userRepository.update(targetUserId, { isActive });
    const { passwordHash, ...userResponse } = { ...user, isActive };
    return userResponse;
  }

  async findByCompany(companyId: string): Promise<Partial<User>[]> {
    const users = await this.userRepository.find({
      where: { companyId },
      order: { name: 'ASC' },
    });
    return users.map(({ passwordHash, ...u }) => u);
  }

  async findOne(id: string, companyId: string): Promise<Partial<User>> {
    const user = await this.userRepository.findOne({ where: { id, companyId } });
    if (!user) throw new NotFoundException('Usuario no encontrado.');
    const { passwordHash, ...userResponse } = user;
    return userResponse;
  }
}
