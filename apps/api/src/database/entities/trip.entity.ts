import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Company } from './company.entity';
import { User } from './user.entity';
import { Vehicle } from './vehicle.entity';
import { GpsCoordinate } from './gps-coordinate.entity';
import { Incident } from './incident.entity';
import { Notification } from './notification.entity';
import { Viatic } from './viatic.entity';

export enum TripStatus {
  SCHEDULED = 'scheduled',
  ON_ROUTE = 'on_route',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity('trips')
export class Trip {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  companyId: string;

  @ManyToOne(() => Company, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'companyId' })
  company: Company;

  @Column()
  driverId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'driverId' })
  driver: User;

  @Column()
  vehicleId: string;

  @ManyToOne(() => Vehicle)
  @JoinColumn({ name: 'vehicleId' })
  vehicle: Vehicle;

  @Column()
  clientId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'clientId' })
  client: User;

  @Column({ length: 200 })
  origin: string;

  @Column({ length: 200 })
  destination: string;

  @Column({ type: 'timestamp' })
  scheduledAt: Date;

  @Column({
    type: 'enum',
    enum: TripStatus,
    default: TripStatus.SCHEDULED,
  })
  status: TripStatus;

  @Column({ nullable: true, type: 'text' })
  cancellationReason: string;

  @OneToMany(() => GpsCoordinate, (c) => c.trip)
  coordinates: GpsCoordinate[];

  @OneToMany(() => Incident, (i) => i.trip)
  incidents: Incident[];

  @OneToMany(() => Notification, (n) => n.trip)
  notifications: Notification[];

  @OneToMany(() => Viatic, (v) => v.trip)
  viatics: Viatic[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
