import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';
import { TrackingGateway } from './tracking.gateway';
import { GpsCoordinate } from '../../database/entities/gps-coordinate.entity';
import { Trip } from '../../database/entities/trip.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GpsCoordinate, Trip])],
  controllers: [TrackingController],
  providers: [TrackingService, TrackingGateway],
  exports: [TrackingService, TrackingGateway],
})
export class TrackingModule {}
