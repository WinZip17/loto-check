import { useEffect, useMemo, useState } from 'react';
import type { SubmitEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Group,
  Input,
  Loader,
  NumberInput,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Navigate } from 'react-router-dom';
import {
  validateUserLotteryThresholds,
  DEFAULT_NOTIFY_GREEN,
  DEFAULT_NOTIFY_YELLOW,
  DEFAULT_HIDDEN_ON_HOME,
  ODDS_BUDGET_RUB,
  ODDS_BUDGET_RUB_MAX,
  ODDS_BUDGET_RUB_MIN,
  FEEDBACK_BODY_MAX_LENGTH,
  FEEDBACK_BODY_MIN_LENGTH,
  FEEDBACK_SUBJECT_MAX_LENGTH,
} from '@loto/shared';
import { BrowserNotifySettings } from '@/components/BrowserNotifySettings';
import {
  changePassword,
  fetchLotterySettings,
  fetchMyFeedback,
  saveLotterySettings,
  sendFeedback,
  setOddsBudgetRub,
} from '@/api/endpoints';
import type { FeedbackMessage, UserLotterySetting } from '@/api/types';
import { formatDateTime } from '@/utils/format';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';

type DraftMap = Record<string, UserLotterySetting>;

function cloneSettings(items: UserLotterySetting[]): DraftMap {
  return Object.fromEntries(items.map((item) => [item.lotteryCode, { ...item }]));
}

function masterState(values: boolean[]): boolean | 'indeterminate' {
  if (values.length === 0) {
    return false;
  }
  if (values.every(Boolean)) {
    return true;
  }
  if (values.every((v) => !v)) {
    return false;
  }
  return 'indeterminate';
}

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const authLoading = useAuthStore((s) => s.loading);

  if (authLoading) {
    return (
      <Group justify="center" py="xl">
        <Loader color="teal" />
      </Group>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!user) {
    return (
      <Stack gap="md" maw={480}>
        <Alert color="yellow" title="Нет связи с сервером">
          Данные профиля появятся после восстановления сети — обновите страницу.
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <Title order={2}>Профиль</Title>
      <Tabs defaultValue="lotteries" keepMounted={false}>
        <Tabs.List>
          <Tabs.Tab value="lotteries">Лотереи</Tabs.Tab>
          <Tabs.Tab value="account">Аккаунт</Tabs.Tab>
          <Tabs.Tab value="feedback">Обратная связь</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="account" pt="md">
          <AccountTab email={user.email} token={token} />
        </Tabs.Panel>
        <Tabs.Panel value="lotteries" pt="md">
          <LotteriesSettingsTab token={token} />
        </Tabs.Panel>
        <Tabs.Panel value="feedback" pt="md">
          <FeedbackTab token={token} />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

function AccountTab({ email, token }: { email: string; token: string }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Пароль должен содержать минимум 8 символов');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setError('Новый пароль и подтверждение не совпадают');
      return;
    }

    setSaving(true);
    try {
      await changePassword(token, { currentPassword, newPassword, newPasswordConfirm });
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      notifications.show({
        title: 'Готово',
        message: 'Пароль обновлён',
        color: 'teal',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сменить пароль');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Paper component="form" onSubmit={onSubmit} maw={480} p="xl" radius="lg" withBorder className="loto-surface">
      <Stack>
        <Text size="sm" c="dimmed">
          Email: {email}
        </Text>
        {error ? (
          <Alert color="red" title="Ошибка">
            {error}
          </Alert>
        ) : null}
        <PasswordInput
          label="Текущий пароль"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.currentTarget.value)}
          required
          autoComplete="current-password"
        />
        <PasswordInput
          label="Новый пароль"
          value={newPassword}
          onChange={(e) => setNewPassword(e.currentTarget.value)}
          required
          autoComplete="new-password"
        />
        <PasswordInput
          label="Подтверждение нового пароля"
          value={newPasswordConfirm}
          onChange={(e) => setNewPasswordConfirm(e.currentTarget.value)}
          required
          autoComplete="new-password"
        />
        <Button type="submit" color="teal" loading={saving}>
          Сменить пароль
        </Button>
      </Stack>
    </Paper>
  );
}

function FeedbackTab({ token }: { token: string }) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<FeedbackMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setHistoryLoading(true);
      try {
        const items = await fetchMyFeedback(token);
        if (!cancelled) setHistory(items);
      } catch {
        // История не критична для формы — молча пропускаем.
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, reloadKey]);

  const trimmedSubject = subject.trim();
  const trimmedBody = body.trim();
  const canSend =
    !sending &&
    trimmedSubject.length >= 1 &&
    trimmedSubject.length <= FEEDBACK_SUBJECT_MAX_LENGTH &&
    trimmedBody.length >= FEEDBACK_BODY_MIN_LENGTH &&
    trimmedBody.length <= FEEDBACK_BODY_MAX_LENGTH;

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSend) return;
    setError(null);
    setSending(true);
    try {
      await sendFeedback(token, { subject: trimmedSubject, body: trimmedBody });
      setSubject('');
      setBody('');
      setReloadKey((k) => k + 1);
      notifications.show({
        title: 'Отправлено',
        message: 'Спасибо! Сообщение получили — ответим по email, если потребуется.',
        color: 'teal',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить сообщение');
    } finally {
      setSending(false);
    }
  }

  return (
    <Stack gap="lg" maw={720}>
      <Paper component="form" onSubmit={onSubmit} p="xl" radius="lg" withBorder className="loto-surface">
        <Stack>
          <Text size="sm" c="dimmed">
            Сообщение увидит администратор. Не отправляйте пароли и другие секреты.
          </Text>
          {error ? (
            <Alert color="red" title="Ошибка">
              {error}
            </Alert>
          ) : null}
          <TextInput
            label="Тема"
            placeholder="Коротко о проблеме"
            value={subject}
            maxLength={FEEDBACK_SUBJECT_MAX_LENGTH}
            onChange={(e) => setSubject(e.currentTarget.value)}
            required
          />
          <Textarea
            label="Сообщение"
            placeholder="Что случилось, что ожидали, как воспроизвести"
            value={body}
            minRows={6}
            maxLength={FEEDBACK_BODY_MAX_LENGTH}
            description={`${trimmedBody.length} / ${FEEDBACK_BODY_MAX_LENGTH} · минимум ${FEEDBACK_BODY_MIN_LENGTH}`}
            onChange={(e) => setBody(e.currentTarget.value)}
            required
          />
          <Group justify="flex-end">
            <Button type="submit" color="teal" loading={sending} disabled={!canSend}>
              Отправить
            </Button>
          </Group>
        </Stack>
      </Paper>

      <Stack gap="sm">
        <Text fw={600}>Мои сообщения</Text>
        {historyLoading ? <Loader size="sm" color="teal" /> : null}
        {!historyLoading && history.length === 0 ? (
          <Text size="sm" c="dimmed">
            Пока нет отправленных сообщений.
          </Text>
        ) : null}
        {history.map((item) => (
          <Paper key={item.id} p="md" radius="md" withBorder className="loto-surface">
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Stack gap={2}>
                <Text fw={600}>{item.subject}</Text>
                <Text size="xs" c="dimmed">
                  {formatDateTime(item.createdAt)}
                </Text>
              </Stack>
              {item.archivedAt ? (
                <Badge color="gray">В архиве</Badge>
              ) : item.readAt ? (
                <Badge color="teal" variant="light">
                  Прочитано
                </Badge>
              ) : (
                <Badge color="yellow" variant="light">
                  Новое
                </Badge>
              )}
            </Group>
            <Text size="sm" mt="xs" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {item.body}
            </Text>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}

function LotteriesSettingsTab({ token }: { token: string }) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const reloadLotteries = useLotteriesStore((s) => s.load);
  const [saved, setSaved] = useState<DraftMap>({});
  const [draft, setDraft] = useState<DraftMap>({});
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oddsBudgetRub, setOddsBudgetLocal] = useState(user?.oddsBudgetRub ?? ODDS_BUDGET_RUB);
  const [oddsBudgetSaving, setOddsBudgetSaving] = useState(false);

  useEffect(() => {
    setOddsBudgetLocal(user?.oddsBudgetRub ?? ODDS_BUDGET_RUB);
  }, [user?.oddsBudgetRub]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await fetchLotterySettings(token);
        if (cancelled) {
          return;
        }
        const map = cloneSettings(items);
        setSaved(map);
        setDraft(map);
        setSelectedCode(items[0]?.lotteryCode ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить настройки');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const codes = useMemo(() => Object.keys(draft), [draft]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const selected = selectedCode ? draft[selectedCode] : null;

  const atDefaults = useMemo(
    () =>
      codes.every((code) => {
        const item = draft[code];
        if (!item) return false;
        return (
          item.minThreshold === item.defaultMinThreshold &&
          item.desiredThreshold === item.defaultDesiredThreshold &&
          item.notifyYellow === DEFAULT_NOTIFY_YELLOW &&
          item.notifyGreen === DEFAULT_NOTIFY_GREEN &&
          item.hiddenOnHome === DEFAULT_HIDDEN_ON_HOME
        );
      }),
    [codes, draft],
  );

  const yellowMaster = masterState(codes.map((c) => draft[c]?.notifyYellow ?? false));
  const greenMaster = masterState(codes.map((c) => draft[c]?.notifyGreen ?? false));

  const anyInvalid = codes.some((code) => {
    const item = draft[code];
    if (!item) {
      return true;
    }
    return Boolean(
      validateUserLotteryThresholds({
        absoluteMinPrize: item.absoluteMinPrize,
        minThreshold: item.minThreshold,
        desiredThreshold: item.desiredThreshold,
      }),
    );
  });

  function patchSelected(patch: Partial<UserLotterySetting>) {
    if (!selectedCode || !draft[selectedCode]) {
      return;
    }
    setDraft((prev) => {
      const current = prev[selectedCode]!;
      const next = { ...current, ...patch };
      if (patch.hiddenOnHome === true) {
        next.notifyYellow = false;
        next.notifyGreen = false;
      }
      return {
        ...prev,
        [selectedCode]: next,
      };
    });
  }

  function setAllNotify(field: 'notifyYellow' | 'notifyGreen', value: boolean) {
    setDraft((prev) => {
      const next: DraftMap = {};
      for (const [code, item] of Object.entries(prev)) {
        next[code] = { ...item, [field]: value };
      }
      return next;
    });
  }

  function onCancel() {
    setDraft(cloneSettings(Object.values(saved)));
    setError(null);
  }

  function onResetDefaults() {
    setError(null);
    setDraft((prev) => {
      const next: DraftMap = {};
      for (const [code, item] of Object.entries(prev)) {
        next[code] = {
          ...item,
          minThreshold: item.defaultMinThreshold,
          desiredThreshold: item.defaultDesiredThreshold,
          notifyYellow: DEFAULT_NOTIFY_YELLOW,
          notifyGreen: DEFAULT_NOTIFY_GREEN,
          hiddenOnHome: DEFAULT_HIDDEN_ON_HOME,
        };
      }
      return next;
    });
    notifications.show({
      title: 'Сброшено',
      message: 'Подставлены значения по умолчанию — нажмите «Сохранить», чтобы применить',
      color: 'teal',
    });
  }

  async function onSave() {
    setError(null);
    for (const item of Object.values(draft)) {
      const msg = validateUserLotteryThresholds({
        absoluteMinPrize: item.absoluteMinPrize,
        minThreshold: item.minThreshold,
        desiredThreshold: item.desiredThreshold,
      });
      if (msg) {
        setError(`${item.name}: ${msg}`);
        return;
      }
    }

    setSaving(true);
    try {
      const items = Object.values(draft).map((item) => ({
        lotteryCode: item.lotteryCode,
        minThreshold: item.minThreshold,
        desiredThreshold: item.desiredThreshold,
        notifyYellow: item.notifyYellow,
        notifyGreen: item.notifyGreen,
        hiddenOnHome: item.hiddenOnHome,
      }));
      const updated = await saveLotterySettings(token, items);
      const map = cloneSettings(updated);
      setSaved(map);
      setDraft(map);
      notifications.show({
        title: 'Сохранено',
        message: 'Настройки лотерей обновлены',
        color: 'teal',
      });
      void reloadLotteries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader color="teal" />
      </Group>
    );
  }

  const selectData = Object.values(draft).map((item) => ({
    value: item.lotteryCode,
    label: item.name,
  }));

  const fieldError =
    selected &&
    validateUserLotteryThresholds({
      absoluteMinPrize: selected.absoluteMinPrize,
      minThreshold: selected.minThreshold,
      desiredThreshold: selected.desiredThreshold,
    });

  return (
    <Paper p="xl" radius="lg" withBorder className="loto-surface">
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Пороги светофора и уведомления — индивидуально. По умолчанию как у гостей: жёлтый выкл, зелёный вкл. Скрытая лотерея не показывается на
          главной; при скрытии уведомления выключаются (можно снова включить вручную).
        </Text>

        <BrowserNotifySettings />

        <Input.Wrapper
          label="Шанс на сумму (₽)"
          description={`Бюджет для колонки «Шанс на ${oddsBudgetRub.toLocaleString('ru-RU')} ₽» на главной (${ODDS_BUDGET_RUB_MIN.toLocaleString('ru-RU')}…${ODDS_BUDGET_RUB_MAX.toLocaleString('ru-RU')}). Если сумма ≤ цены билета — показывается шанс за 1 билет.`}
        >
          <Group align="center" gap="sm" wrap="wrap" preventGrowOverflow={false} mt={6}>
            <NumberInput
              value={oddsBudgetRub}
              min={ODDS_BUDGET_RUB_MIN}
              max={ODDS_BUDGET_RUB_MAX}
              step={100}
              thousandSeparator=" "
              suffix=" ₽"
              allowDecimal={false}
              onChange={(value) => setOddsBudgetLocal(typeof value === 'number' ? value : oddsBudgetRub)}
              style={{ flex: '1 1 220px' }}
            />
            <Button
              color="teal"
              loading={oddsBudgetSaving}
              disabled={oddsBudgetRub === (user?.oddsBudgetRub ?? ODDS_BUDGET_RUB)}
              onClick={() => {
                void (async () => {
                  setOddsBudgetSaving(true);
                  setError(null);
                  try {
                    const { oddsBudgetRub: savedBudget } = await setOddsBudgetRub(token, oddsBudgetRub);
                    if (user) {
                      setUser({ ...user, oddsBudgetRub: savedBudget });
                    }
                    setOddsBudgetLocal(savedBudget);
                    notifications.show({ title: 'Готово', message: `Шанс считается на ${savedBudget.toLocaleString('ru-RU')} ₽`, color: 'teal' });
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Не удалось сохранить бюджет шанса');
                  } finally {
                    setOddsBudgetSaving(false);
                  }
                })();
              }}
            >
              Сохранить сумму
            </Button>
          </Group>
        </Input.Wrapper>

        {error ? (
          <Alert color="red" title="Ошибка">
            {error}
          </Alert>
        ) : null}

        <Stack gap="xs">
          <Text size="sm" fw={600}>
            Уведомления для всех лотерей
          </Text>
          <Checkbox
            label="Всем — жёлтый"
            checked={yellowMaster === true}
            indeterminate={yellowMaster === 'indeterminate'}
            onChange={(e) => setAllNotify('notifyYellow', e.currentTarget.checked)}
          />
          <Checkbox
            label="Всем — зелёный"
            checked={greenMaster === true}
            indeterminate={greenMaster === 'indeterminate'}
            onChange={(e) => setAllNotify('notifyGreen', e.currentTarget.checked)}
          />
        </Stack>

        <Select label="Лотерея" data={selectData} value={selectedCode} onChange={(value) => setSelectedCode(value)} allowDeselect={false} />

        {selected ? (
          <Stack gap="md">
            <Title order={4}>{selected.name}</Title>
            <Checkbox
              label="Скрыть на главной"
              description="Лотерея не будет в списке на главной странице"
              checked={selected.hiddenOnHome}
              onChange={(e) => patchSelected({ hiddenOnHome: e.currentTarget.checked })}
            />
            <Text size="xs" c="dimmed">
              Минимум не ниже {selected.absoluteMinPrize.toLocaleString('ru-RU')} ₽; минимальный порог должен быть меньше желаемого.
            </Text>

            <Group align="flex-end" grow preventGrowOverflow={false} wrap="wrap">
              <NumberInput
                label="Минимальный суперприз (жёлтый)"
                value={selected.minThreshold}
                min={selected.absoluteMinPrize}
                thousandSeparator=" "
                suffix=" ₽"
                onChange={(value) =>
                  patchSelected({
                    minThreshold: typeof value === 'number' ? value : selected.minThreshold,
                  })
                }
                styles={{ input: { borderColor: 'var(--mantine-color-yellow-6)' } }}
                style={{ flex: '1 1 220px' }}
              />
              <Checkbox
                label="Уведомлять"
                checked={selected.notifyYellow}
                onChange={(e) => patchSelected({ notifyYellow: e.currentTarget.checked })}
                mb={6}
              />
            </Group>

            <Group align="flex-end" grow preventGrowOverflow={false} wrap="wrap">
              <NumberInput
                label="Желаемый суперприз (зелёный)"
                value={selected.desiredThreshold}
                min={selected.absoluteMinPrize + 1}
                thousandSeparator=" "
                suffix=" ₽"
                onChange={(value) =>
                  patchSelected({
                    desiredThreshold: typeof value === 'number' ? value : selected.desiredThreshold,
                  })
                }
                styles={{ input: { borderColor: 'var(--mantine-color-teal-6)' } }}
                style={{ flex: '1 1 220px' }}
              />
              <Checkbox
                label="Уведомлять"
                checked={selected.notifyGreen}
                onChange={(e) => patchSelected({ notifyGreen: e.currentTarget.checked })}
                mb={6}
              />
            </Group>

            {fieldError ? (
              <Text size="sm" c="red">
                {fieldError}
              </Text>
            ) : null}
          </Stack>
        ) : null}

        <Group>
          <Button color="teal" disabled={!dirty || anyInvalid} loading={saving} onClick={() => void onSave()}>
            Сохранить
          </Button>
          <Button variant="default" disabled={!dirty || saving} onClick={onCancel}>
            Отменить
          </Button>
          <Button variant="light" color="gray" disabled={saving || atDefaults} onClick={onResetDefaults}>
            Сбросить по умолчанию
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
