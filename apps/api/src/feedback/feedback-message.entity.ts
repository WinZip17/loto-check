import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { FEEDBACK_SUBJECT_MAX_LENGTH } from '@loto/shared';
import { User } from '../users/user.entity';

/**
 * Сообщение обратной связи. Хранится только plain text:
 * пользователь не может задать ни id, ни email, ни статус.
 */
@Entity('feedback_messages')
export class FeedbackMessage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: FEEDBACK_SUBJECT_MAX_LENGTH })
  subject!: string;

  @Column({ type: 'text' })
  body!: string;

  /** Просмотрено админом (архивировать можно только после просмотра). */
  @Column({ name: 'read_at', type: 'timestamptz', nullable: true })
  readAt!: Date | null;

  @Index()
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @Index()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
