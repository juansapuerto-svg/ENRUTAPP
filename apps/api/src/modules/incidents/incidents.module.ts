import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IncidentsController, IncidentsHistoryController } from './incidents.controller';
import { IncidentsService } from './incidents.service';
import { Incident } from '../../database/entities/incident.entity';
import { Trip } from '../../database/entities/trip.entity';
import { User } from '../../database/entities/user.entity';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Incident, Trip, User]),
    NotificationsModule,
  ],
  controllers: [IncidentsController, IncidentsHistoryController],
  providers: [IncidentsService],
  exports: [IncidentsService],
})
export class IncidentsModule {}
