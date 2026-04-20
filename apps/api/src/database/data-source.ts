import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { Company } from './entities/company.entity';
import { User } from './entities/user.entity';
import { Vehicle } from './entities/vehicle.entity';
import { Trip } from './entities/trip.entity';
import { GpsCoordinate } from './entities/gps-coordinate.entity';
import { Incident } from './entities/incident.entity';
import { Maintenance } from './entities/maintenance.entity';
import { Notification } from './entities/notification.entity';
import { Viatic } from './entities/viatic.entity';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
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
  migrations: ['src/database/migrations/*.ts'],
  synchronize: true,
  logging: false,
});
