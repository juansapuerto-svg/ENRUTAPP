import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from './database/entities/company.entity';
import { User } from './database/entities/user.entity';
import { Vehicle } from './database/entities/vehicle.entity';
import { Trip } from './database/entities/trip.entity';
import { GpsCoordinate } from './database/entities/gps-coordinate.entity';
import { Incident } from './database/entities/incident.entity';
import { Maintenance } from './database/entities/maintenance.entity';
import { Notification } from './database/entities/notification.entity';
import { Viatic } from './database/entities/viatic.entity';

// Módulos de negocio
import { AuthModule } from './modules/auth/auth.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { UsersModule } from './modules/users/users.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { ClientsModule } from './modules/clients/clients.module';
import { TripsModule } from './modules/trips/trips.module';
import { TrackingModule } from './modules/tracking/tracking.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    // Configuración global
   ConfigModule.forRoot({ isGlobal: true, envFilePath: '../../.env' }),

    // Base de datos
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('DATABASE_URL'),
        entities: [
          Company,
          User,
          Vehicle,
          Trip,
          GpsCoordinate,
          Incident,
          Maintenance,
          Notification,
          Viatic,
        ],
        synchronize: configService.get<string>('NODE_ENV') !== 'production',
        logging: configService.get<string>('NODE_ENV') === 'development',
        ssl:
          configService.get<string>('NODE_ENV') === 'production'
            ? { rejectUnauthorized: false }
            : false,
      }),
      inject: [ConfigService],
    }),

    // Módulos de negocio
    AuthModule,
    CompaniesModule,
    UsersModule,
    DriversModule,
    VehiclesModule,
    ClientsModule,
    TripsModule,
    TrackingModule,
    IncidentsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
