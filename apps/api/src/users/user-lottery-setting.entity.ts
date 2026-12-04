import { TrafficLight } from '@loto/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('user_lottery_settings')
@Index(['userId', 'lotteryCode'], { unique: true })
export class UserLotterySetting {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'lottery_code', type: 'varchar', length: 64 })
  lotteryCode!: string;

  @Column({ name: 'min_threshold', type: 'int' })
  minThreshold!: number;

  @Column({ name: 'desired_threshold', type: 'int' })
  desiredThreshold!: number;

  @Column({ name: 'notify_yellow', type: 'boolean', default: false })
  notifyYellow!: boolean;

  @Column({ name: 'notify_green', type: 'boolean', default: true })
  notifyGreen!: boolean;

  /** Скрыть лотерею на главной (клиент фильтрует; API списков не меняется). */
  @Column({ name: 'hidden_on_home', type: 'boolean', default: false })
  hiddenOnHome!: boolean;

  /**
   * Последний известный цвет для этого пользователя (детект перехода).
   * null = ещё не было baseline.
   */
  @Column({ name: 'last_traffic_light', type: 'varchar', length: 16, nullable: true })
  lastTrafficLight!: TrafficLight | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
