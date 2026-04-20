import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { Notification } from '../../database/entities/notification.entity';
import { User } from '../../database/entities/user.entity';
import { Trip } from '../../database/entities/trip.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private configService: ConfigService,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: this.configService.get<number>('SMTP_PORT', 587),
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  private async sendEmail(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"EnRutApp" <${this.configService.get('SMTP_USER')}>`,
        to,
        subject,
        html,
      });
    } catch (error) {
      this.logger.warn(`No se pudo enviar el correo a ${to}: ${error.message}`);
    }
  }

  private async createNotification(
    userId: string,
    tripId: string,
    type: string,
    message: string,
  ): Promise<Notification> {
    const notification = this.notificationRepository.create({
      userId,
      tripId,
      type,
      message,
    });
    return this.notificationRepository.save(notification);
  }

  async sendPasswordResetEmail(
    email: string,
    name: string,
    token: string,
  ): Promise<void> {
    const html = `
      <h2>Recuperación de contraseña — EnRutApp</h2>
      <p>Hola <strong>${name}</strong>,</p>
      <p>Recibimos una solicitud para restablecer su contraseña.</p>
      <p>Use el siguiente token en la plataforma:</p>
      <p><strong>${token}</strong></p>
      <p>Este enlace expira en 1 hora.</p>
      <p>Si no solicitó este cambio, ignore este correo.</p>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(email, 'Recuperación de contraseña — EnRutApp', html);
  }

  async notifyTripStarted(trip: Trip): Promise<void> {
    // RF39: Email al cliente
    const client = await this.userRepository.findOne({
      where: { id: trip.clientId },
    });
    if (!client) return;

    const message = `Su carga ha iniciado el recorrido desde "${trip.origin}" hacia "${trip.destination}".`;

    await this.createNotification(
      client.id,
      trip.id,
      'trip_started',
      message,
    );

    const html = `
      <h2>Su envío está en camino — EnRutApp</h2>
      <p>Hola <strong>${client.name}</strong>,</p>
      <p>${message}</p>
      <p><strong>Fecha programada:</strong> ${new Date(trip.scheduledAt).toLocaleDateString('es-CO')}</p>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(client.email, 'Su envío está en camino — EnRutApp', html);
  }

  async notifyTripDelivered(trip: Trip, adminEmail: string, adminName: string, adminId: string): Promise<void> {
    // RF40: Email a cliente + admin
    const client = await this.userRepository.findOne({
      where: { id: trip.clientId },
    });
    if (!client) return;

    const message = `Su carga ha sido entregada exitosamente en "${trip.destination}".`;

    await this.createNotification(client.id, trip.id, 'delivered', message);
    await this.createNotification(adminId, trip.id, 'delivered', `Viaje entregado: ${trip.origin} → ${trip.destination}`);

    const clientHtml = `
      <h2>Envío entregado — EnRutApp</h2>
      <p>Hola <strong>${client.name}</strong>,</p>
      <p>${message}</p>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(client.email, 'Envío entregado exitosamente — EnRutApp', clientHtml);

    const adminHtml = `
      <h2>Viaje entregado — EnRutApp</h2>
      <p>Hola <strong>${adminName}</strong>,</p>
      <p>El viaje <strong>${trip.origin} → ${trip.destination}</strong> ha sido entregado.</p>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(adminEmail, 'Viaje entregado — EnRutApp', adminHtml);
  }

  async notifyIncident(
    trip: Trip,
    incidentDescription: string,
    incidentType: string,
    adminEmail: string,
    adminName: string,
    adminId: string,
  ): Promise<void> {
    // RF41: Email al admin
    const message = `Se registró una novedad (${incidentType}) en el viaje ${trip.origin} → ${trip.destination}: ${incidentDescription}`;

    await this.createNotification(adminId, trip.id, 'incident', message);

    const html = `
      <h2>Novedad registrada — EnRutApp</h2>
      <p>Hola <strong>${adminName}</strong>,</p>
      <p>Se registró una novedad en un viaje activo:</p>
      <ul>
        <li><strong>Viaje:</strong> ${trip.origin} → ${trip.destination}</li>
        <li><strong>Tipo:</strong> ${incidentType}</li>
        <li><strong>Descripción:</strong> ${incidentDescription}</li>
      </ul>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(adminEmail, 'Novedad registrada en viaje — EnRutApp', html);
  }

  async notifyTripAssigned(driver: User, trip: Trip): Promise<void> {
    // RF42: Email al conductor
    const message = `Se le ha asignado un nuevo viaje: "${trip.origin}" → "${trip.destination}" programado para el ${new Date(trip.scheduledAt).toLocaleDateString('es-CO')}.`;

    await this.createNotification(driver.id, trip.id, 'assigned', message);

    const html = `
      <h2>Nuevo viaje asignado — EnRutApp</h2>
      <p>Hola <strong>${driver.name}</strong>,</p>
      <p>${message}</p>
      <hr><p>EnRutApp — Gestión de transporte de carga</p>
    `;
    await this.sendEmail(
      driver.email,
      'Nuevo viaje asignado — EnRutApp',
      html,
    );
  }

  async getMyNotifications(userId: string): Promise<Notification[]> {
    return this.notificationRepository.find({
      where: { userId },
      order: { sentAt: 'DESC' },
      take: 50,
    });
  }

  async markAsRead(notificationId: string, userId: string): Promise<void> {
    await this.notificationRepository.update(
      { id: notificationId, userId },
      { isRead: true },
    );
  }
}
