import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Trip } from './trip.entity';
import { User } from './user.entity';

export enum IncidentType {
  ACCIDENT = 'accident',
  DELAY = 'delay',
  ROUTE_CHANGE = 'route_change',
  BREAKDOWN = 'breakdown',
  OTHER = 'other',
}

@Entity('incidents')
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tripId: string;

  @ManyToOne(() => Trip, (t) => t.incidents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tripId' })
  trip: Trip;

  @Column()
  reportedById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reportedById' })
  reportedBy: User;

  @Column({ type: 'enum', enum: IncidentType })
  type: IncidentType;

  @Column({ type: 'text' })
  description: string;

  @CreateDateColumn()
  reportedAt: Date;
}
