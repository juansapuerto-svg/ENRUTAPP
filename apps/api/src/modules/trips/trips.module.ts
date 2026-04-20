import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';
import { TripStatusService } from './trip-status.service';
import { Trip } from '../../database/entities/trip.entity';
import { User } from '../../database/entities/user.entity';
import { Vehicle } from '../../database/entities/vehicle.entity';
import { Viatic } from '../../database/entities/viatic.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Trip, User, Vehicle, Viatic]),
    NotificationsModule,
  ],
  controllers: [TripsController],
  providers: [TripsService, TripStatusService],
  exports: [TripsService],
})
export class TripsModule {}
