import { UserRole } from '@loto/shared';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({
    type: 'varchar',
    length: 32,
    default: UserRole.User,
  })
  role!: UserRole;

  /** Заблокированный пользователь не может войти. */
  @Column({ name: 'is_blocked', type: 'boolean', default: false })
  isBlocked!: boolean;

  /** Нативные push (FCM). Включается пользователем в профиле mobile. */
  @Column({ name: 'push_enabled', type: 'boolean', default: false })
  pushEnabled!: boolean;

  /** Бюджет (₽) для колонки «шанс на N ₽». Гости / дефолт — 1000. */
  @Column({ name: 'odds_budget_rub', type: 'int', default: 1000 })
  oddsBudgetRub!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
