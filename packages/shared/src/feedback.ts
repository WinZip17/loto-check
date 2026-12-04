/** Лимиты обратной связи (общие для web/mobile/API). */
export const FEEDBACK_SUBJECT_MAX_LENGTH = 120;
export const FEEDBACK_BODY_MIN_LENGTH = 10;
export const FEEDBACK_BODY_MAX_LENGTH = 4000;

/** Анти-спам: не чаще одного сообщения за N секунд и не больше N в сутки. */
export const FEEDBACK_COOLDOWN_SECONDS = 30;
export const FEEDBACK_MAX_PER_DAY = 20;

export type FeedbackMessageView = {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  archivedAt: string | null;
};
