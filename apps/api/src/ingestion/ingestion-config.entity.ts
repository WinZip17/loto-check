import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('ingestion_configs')
export class IngestionConfig {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  key!: string;

  /** URL info-new. */
  @Column({ type: 'varchar', length: 1024 })
  url!: string;

  /** URL time-to-draw. */
  @Column({
    name: 'time_to_draw_url',
    type: 'varchar',
    length: 1024,
    default: 'https://www.stoloto.ru/p/api/mobile/api/v35/service/games/details/time-to-draw',
  })
  timeToDrawUrl!: string;

  /** Интервал между успешными опросами, секунды. */
  @Column({ name: 'interval_seconds', type: 'int' })
  intervalSeconds!: number;

  /** Пауза перед повтором после ошибки, секунды. */
  @Column({ name: 'retry_delay_seconds', type: 'int' })
  retryDelaySeconds!: number;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @Column({ name: 'timeout_ms', type: 'int', default: 15_000 })
  timeoutMs!: number;

  /** Значение заголовка gosloto-partner; пусто — fallback env / дефолт shared. */
  @Column({ name: 'gosloto_partner', type: 'varchar', length: 256, default: '' })
  goslotoPartner!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
