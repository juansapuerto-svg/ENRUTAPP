import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../../database/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { NotificationsService } from '../notifications/notifications.service';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

@Injectable()
export class AuthService {
  // Blacklist de tokens (en producción usar Redis)
  private tokenBlacklist = new Set<string>();
  // Tokens de recuperación de contraseña: token → userId
  private resetTokens = new Map<string, { userId: string; expiresAt: Date }>();

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private notificationsService: NotificationsService,
  ) {}

  async login(
    loginDto: LoginDto,
  ): Promise<{ accessToken: string; user: Partial<User> }> {
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Su cuenta está desactivada. Contacte al administrador.',
      );
    }

    // Verificar bloqueo por intentos fallidos
    if (user.lockedUntil && new Date() < user.lockedUntil) {
      const minutosRestantes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000,
      );
      throw new UnauthorizedException(
        `Cuenta bloqueada. Intente de nuevo en ${minutosRestantes} minuto(s).`,
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      // Incrementar intentos fallidos
      const newAttempts = (user.failedLoginAttempts || 0) + 1;
      const updateData: Partial<User> = { failedLoginAttempts: newAttempts };

      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = new Date();
        lockedUntil.setMinutes(lockedUntil.getMinutes() + LOCKOUT_MINUTES);
        updateData.lockedUntil = lockedUntil;
        await this.userRepository.update(user.id, updateData);
        throw new UnauthorizedException(
          `Demasiados intentos fallidos. Cuenta bloqueada por ${LOCKOUT_MINUTES} minutos.`,
        );
      }

      await this.userRepository.update(user.id, updateData);
      const restantes = MAX_FAILED_ATTEMPTS - newAttempts;
      throw new UnauthorizedException(
        `Credenciales inválidas. Le quedan ${restantes} intento(s).`,
      );
    }

    // Resetear intentos fallidos al hacer login exitoso
    await this.userRepository.update(user.id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    const payload = {
      sub: user.id,
      companyId: user.companyId || null,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);

    const { passwordHash, ...userResponse } = user;
    return { accessToken, user: userResponse };
  }

  async logout(token: string): Promise<void> {
    this.tokenBlacklist.add(token);
  }

  isTokenBlacklisted(token: string): boolean {
    return this.tokenBlacklist.has(token);
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { email: dto.email.toLowerCase() },
    });

    // No revelar si el correo existe o no (seguridad)
    if (!user) return;

    // Generar token único
    const token =
      Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    this.resetTokens.set(token, { userId: user.id, expiresAt });

    await this.notificationsService.sendPasswordResetEmail(
      user.email,
      user.name,
      token,
    );
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const tokenData = this.resetTokens.get(dto.token);
    if (!tokenData) {
      throw new BadRequestException(
        'El enlace de recuperación es inválido o ha expirado.',
      );
    }

    if (new Date() > tokenData.expiresAt) {
      this.resetTokens.delete(dto.token);
      throw new BadRequestException(
        'El enlace de recuperación ha expirado. Solicite uno nuevo.',
      );
    }

    const user = await this.userRepository.findOne({
      where: { id: tokenData.userId },
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.userRepository.update(user.id, { passwordHash });
    this.resetTokens.delete(dto.token);
  }
}
