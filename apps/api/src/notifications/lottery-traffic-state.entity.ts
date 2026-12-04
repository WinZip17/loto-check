import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { TrafficLight } from '@loto/shared';

/** Последнее известное состояние светофора (для детекта перехода). */
@Entity('lottery_traffic_states')
export class LotteryTrafficState {
  @PrimaryColumn({ name: 'stoloto_name', type: 'varchar', length: 128 })
  stolotoName!: string;

  @Column({ name: 'traffic_light', type: 'varchar', length: 16 })
  trafficLight!: TrafficLight;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
