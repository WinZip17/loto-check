import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * Каталог лотерей для сайта. PK = stolotoName (= внутренний code).
 * Сид из @loto/shared при первом запуске; дальше — только БД.
 */
@Entity('lottery_configs')
export class LotteryConfig {
  /** Совпадает со Stoloto `name` / внутренним code. */
  @PrimaryColumn({ name: 'stoloto_name', type: 'varchar', length: 128 })
  stolotoName!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name!: string | null;

  @Column({ name: 'stoloto_game_url', type: 'varchar', length: 1024, nullable: true })
  stolotoGameUrl!: string | null;

  /**
   * Знаменатель шанса суперприза на 1 билет (число N в «1:N»).
   * Пример: 709000 → на сайте «1:709k»; шанс на бюджет считает клиент от цены билета.
   */
  @Column({ name: 'odds_denominator', type: 'bigint', nullable: true })
  oddsDenominator!: string | null;

  /**
   * Пояснение шансов по категориям приза: [{ label, odds }, …].
   * null / [] — иконки (i) на клиентах нет. Не влияет на isReady.
   */
  @Column({ name: 'odds_hint_lines', type: 'jsonb', nullable: true })
  oddsHintLines!: Array<{ label: string; odds: string }> | null;

  @Column({ name: 'absolute_min_prize', type: 'int', nullable: true })
  absoluteMinPrize!: number | null;

  @Column({ name: 'min_threshold', type: 'int', nullable: true })
  minThreshold!: number | null;

  @Column({ name: 'desired_threshold', type: 'int', nullable: true })
  desiredThreshold!: number | null;

  @Column({ name: 'is_ready', type: 'boolean', default: false })
  isReady!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
