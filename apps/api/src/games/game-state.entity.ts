import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * Актуальный снимок игры из Stoloto.
 * При ошибке запроса строки не трогаем — остаются предыдущие успешные данные.
 * История всех запросов на этом этапе не ведётся (можно добавить позже).
 */
@Entity('game_states')
export class GameState {
  /** `game.name` / `draws[].game` из API Stoloto. */
  @PrimaryColumn({ type: 'varchar', length: 128 })
  name!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  status!: string | null;

  /** Unix `draw.date` → timestamptz (время розыгрыша). */
  @Column({ name: 'draw_at', type: 'timestamptz', nullable: true })
  drawAt!: Date | null;

  @Column({ name: 'super_prize', type: 'bigint', nullable: true })
  superPrize!: string | null;

  @Column({ name: 'jackpot_guaranteed', type: 'bigint', nullable: true })
  jackpotGuaranteed!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  jackpots!: number[] | null;

  /** Цена билета из `draw.betCost`. */
  @Column({ name: 'bet_cost', type: 'int', nullable: true })
  betCost!: number | null;

  /** Секунды до розыгрыша из time-to-draw (`remainingSeconds`). */
  @Column({ name: 'remaining_seconds', type: 'int', nullable: true })
  remainingSeconds!: number | null;

  /**
   * Когда `remainingSeconds` последний раз записан из time-to-draw.
   * Не путать с `fetchedAt` (любое успешное обновление строки).
   */
  @Column({ name: 'remaining_synced_at', type: 'timestamptz', nullable: true })
  remainingSyncedAt!: Date | null;

  /** Когда данные успешно обновлены с API (info-new и/или time-to-draw). */
  @Column({ name: 'fetched_at', type: 'timestamptz' })
  fetchedAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
