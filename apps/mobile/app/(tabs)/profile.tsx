import { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { ActivityIndicator, Button, Checkbox, Divider, SegmentedButtons, Switch, Text, TextInput, useTheme } from 'react-native-paper';
import {
  DEFAULT_HIDDEN_ON_HOME,
  DEFAULT_NOTIFY_GREEN,
  DEFAULT_NOTIFY_YELLOW,
  FEEDBACK_BODY_MAX_LENGTH,
  FEEDBACK_BODY_MIN_LENGTH,
  FEEDBACK_SUBJECT_MAX_LENGTH,
  ODDS_BUDGET_RUB,
  ODDS_BUDGET_RUB_MAX,
  ODDS_BUDGET_RUB_MIN,
  validateUserLotteryThresholds,
} from '@loto/shared';
import { getConnectivityMessage } from '@/api/client';
import {
  changePassword,
  fetchLotterySettings,
  fetchMe,
  fetchMyFeedback,
  requestTestPush,
  saveLotterySettings,
  sendFeedback,
  setOddsBudgetRub,
} from '@/api/endpoints';
import type { FeedbackMessage, UserLotterySetting } from '@/api/types';
import { openOfflineIfConnectivityError, openOfflineScreen } from '@/navigation/offline';
import { disableNativePush, enableNativePush, ensureNativePushReadyForTest, isAndroidPushSupported, isExpoGo } from '@/push/nativePush';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { useThemeStore } from '@/stores/themeStore';
import { useToastStore } from '@/stores/toastStore';
import { isSuperAdminRole } from '@/utils/roles';

type DraftMap = Record<string, UserLotterySetting>;

function cloneSettings(items: UserLotterySetting[]): DraftMap {
  return Object.fromEntries(items.map((item) => [item.lotteryCode, { ...item }]));
}

function masterState(values: boolean[]): boolean | 'indeterminate' {
  if (values.length === 0) return false;
  if (values.every(Boolean)) return true;
  if (values.every((v) => !v)) return false;
  return 'indeterminate';
}

export default function ProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const loading = useAuthStore((s) => s.loading);
  const hydrated = useAuthStore((s) => s.hydrated);
  const logout = useAuthStore((s) => s.logout);
  const scheme = useThemeStore((s) => s.scheme);
  const toggleTheme = useThemeStore((s) => s.toggle);

  if (!hydrated || loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!token) {
    return (
      <View style={[styles.guest, { backgroundColor: theme.colors.background }]}>
        <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onBackground }]}>
          Профиль
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Войдите, чтобы настроить пороги светофора, уведомления и скрытие лотерей.
        </Text>
        <Link href="/login" asChild>
          <Button mode="contained">Войти</Button>
        </Link>
        <Link href="/register" asChild>
          <Button mode="outlined">Регистрация</Button>
        </Link>
        <Button mode="text" onPress={() => void toggleTheme()}>
          Тема: {scheme === 'dark' ? 'тёмная' : 'светлая'}
        </Button>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.guest, { backgroundColor: theme.colors.background }]}>
        <Text variant="titleLarge" style={[styles.title, { color: theme.colors.onBackground }]}>
          Профиль
        </Text>
        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          Нет связи с сервером. Сессия сохранена — данные профиля подтянутся после восстановления сети.
        </Text>
        <Button
          mode="contained"
          onPress={() => {
            openOfflineScreen('Нет связи с сервером. Проверьте интернет.', '/profile');
          }}
        >
          Обновить
        </Button>
        <Button mode="text" onPress={() => void logout()}>
          Выйти
        </Button>
      </View>
    );
  }

  return <AuthedProfile token={token} email={user.email} onLogout={() => void logout()} />;
}

function AuthedProfile({ token, email, onLogout }: { token: string; email: string; onLogout: () => void }) {
  const theme = useTheme();
  const pathname = usePathname();
  const reloadLotteries = useLotteriesStore((s) => s.load);
  const showToast = useToastStore((s) => s.show);
  const scheme = useThemeStore((s) => s.scheme);
  const toggleTheme = useThemeStore((s) => s.toggle);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [tab, setTab] = useState<'account' | 'lotteries' | 'feedback'>('lotteries');
  const [saved, setSaved] = useState<DraftMap>({});
  const [draft, setDraft] = useState<DraftMap>({});
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushEnabled, setPushEnabledLocal] = useState(Boolean(user?.pushEnabled));
  const [oddsBudgetRub, setOddsBudgetLocal] = useState(user?.oddsBudgetRub ?? ODDS_BUDGET_RUB);
  const [oddsBudgetBusy, setOddsBudgetBusy] = useState(false);
  const [testPushBusy, setTestPushBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  const [feedbackSubject, setFeedbackSubject] = useState('');
  const [feedbackBody, setFeedbackBody] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackMessage[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackReloadKey, setFeedbackReloadKey] = useState(0);

  useEffect(() => {
    setPushEnabledLocal(Boolean(user?.pushEnabled));
  }, [user?.pushEnabled]);

  useEffect(() => {
    setOddsBudgetLocal(user?.oddsBudgetRub ?? ODDS_BUDGET_RUB);
  }, [user?.oddsBudgetRub]);

  useEffect(() => {
    if (tab !== 'feedback') return;
    let cancelled = false;
    (async () => {
      setFeedbackLoading(true);
      try {
        const items = await fetchMyFeedback(token);
        if (!cancelled) setFeedbackHistory(items);
      } catch {
        // История не критична для отправки — не блокируем форму.
      } finally {
        if (!cancelled) setFeedbackLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, token, feedbackReloadKey]);

  const feedbackSubjectTrimmed = feedbackSubject.trim();
  const feedbackBodyTrimmed = feedbackBody.trim();
  const canSendFeedback =
    !feedbackSending &&
    feedbackSubjectTrimmed.length >= 1 &&
    feedbackSubjectTrimmed.length <= FEEDBACK_SUBJECT_MAX_LENGTH &&
    feedbackBodyTrimmed.length >= FEEDBACK_BODY_MIN_LENGTH &&
    feedbackBodyTrimmed.length <= FEEDBACK_BODY_MAX_LENGTH;

  async function onSendFeedback() {
    if (!canSendFeedback) return;
    setFeedbackSending(true);
    setFeedbackError(null);
    try {
      await sendFeedback(token, { subject: feedbackSubjectTrimmed, body: feedbackBodyTrimmed });
      setFeedbackSubject('');
      setFeedbackBody('');
      setFeedbackReloadKey((k) => k + 1);
      showToast({ title: 'Отправлено', message: 'Спасибо! Сообщение получили.', kind: 'green' });
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Не удалось отправить сообщение');
    } finally {
      setFeedbackSending(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setSettingsLoading(true);
      try {
        const items = await fetchLotterySettings(token);
        if (cancelled) return;
        const map = cloneSettings(items);
        setSaved(map);
        setDraft(map);
        setSelectedCode(items[0]?.lotteryCode ?? null);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        if (openOfflineIfConnectivityError(err, pathname || '/profile')) {
          setError(getConnectivityMessage(err));
          return;
        }
        setError(err instanceof Error ? err.message : 'Не удалось загрузить настройки');
      } finally {
        if (!cancelled) setSettingsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, pathname]);

  const codes = useMemo(() => Object.keys(draft), [draft]);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const selected = selectedCode ? draft[selectedCode] : null;
  const yellowMaster = useMemo(() => masterState(codes.map((c) => draft[c]?.notifyYellow ?? false)), [codes, draft]);
  const greenMaster = useMemo(() => masterState(codes.map((c) => draft[c]?.notifyGreen ?? false)), [codes, draft]);

  function patchSelected(patch: Partial<UserLotterySetting>) {
    if (!selectedCode || !draft[selectedCode]) return;
    setDraft((prev) => {
      const current = prev[selectedCode]!;
      const next = { ...current, ...patch };
      if (patch.hiddenOnHome === true) {
        next.notifyYellow = false;
        next.notifyGreen = false;
      }
      return { ...prev, [selectedCode]: next };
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

  function onResetDefaults() {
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
    showToast({ title: 'Сброшено', message: 'Нажмите «Сохранить», чтобы применить', kind: 'info' });
  }

  async function onSaveSettings() {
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
      const updated = await saveLotterySettings(
        token,
        Object.values(draft).map((item) => ({
          lotteryCode: item.lotteryCode,
          minThreshold: item.minThreshold,
          desiredThreshold: item.desiredThreshold,
          notifyYellow: item.notifyYellow,
          notifyGreen: item.notifyGreen,
          hiddenOnHome: item.hiddenOnHome,
        })),
      );
      const map = cloneSettings(updated);
      setSaved(map);
      setDraft(map);
      showToast({ title: 'Сохранено', message: 'Настройки лотерей обновлены', kind: 'green' });
      void reloadLotteries();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить');
    } finally {
      setSaving(false);
    }
  }

  async function onChangePassword() {
    setError(null);
    try {
      await changePassword(token, { currentPassword, newPassword, newPasswordConfirm });
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      showToast({ title: 'Готово', message: 'Пароль обновлён', kind: 'green' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сменить пароль');
    }
  }

  async function onTogglePush(next: boolean) {
    if (!isAndroidPushSupported()) {
      showToast({
        title: 'Push',
        message: 'Нативные push пока только на Android. iOS — в бэклоге.',
        kind: 'yellow',
      });
      return;
    }
    setPushBusy(true);
    setError(null);
    try {
      if (next) {
        await enableNativePush(token);
        setPushEnabledLocal(true);
        showToast({
          title: 'Push включены',
          message: 'Системные уведомления при жёлтом/зелёном по вашим галочкам',
          kind: 'green',
        });
      } else {
        await disableNativePush(token);
        setPushEnabledLocal(false);
        showToast({ title: 'Push выключены', message: 'Токены устройства сняты', kind: 'yellow' });
      }
      const me = await fetchMe(token);
      setUser(me);
    } catch (err) {
      setPushEnabledLocal(Boolean(user?.pushEnabled));
      setError(err instanceof Error ? err.message : 'Не удалось изменить push');
    } finally {
      setPushBusy(false);
    }
  }

  if (settingsLoading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>
        {email}
      </Text>
      <Button mode="text" onPress={() => void toggleTheme()}>
        Тема: {scheme === 'dark' ? 'тёмная' : 'светлая'}
      </Button>
      <SegmentedButtons
        value={tab}
        onValueChange={(v) => setTab(v as 'account' | 'lotteries' | 'feedback')}
        buttons={[
          { value: 'lotteries', label: 'Лотереи' },
          { value: 'account', label: 'Аккаунт' },
          { value: 'feedback', label: 'Связь' },
        ]}
      />

      {error ? (
        <Text style={styles.error} variant="bodyMedium">
          {error}
        </Text>
      ) : null}

      {tab === 'feedback' ? (
        <View style={styles.block}>
          <Text variant="bodySmall" style={styles.hint}>
            Сообщение увидит администратор. Не отправляйте пароли и другие секреты.
          </Text>
          {feedbackError ? (
            <Text style={styles.error} variant="bodyMedium">
              {feedbackError}
            </Text>
          ) : null}
          <TextInput
            label="Тема"
            value={feedbackSubject}
            maxLength={FEEDBACK_SUBJECT_MAX_LENGTH}
            onChangeText={setFeedbackSubject}
          />
          <TextInput
            label="Сообщение"
            value={feedbackBody}
            multiline
            numberOfLines={6}
            maxLength={FEEDBACK_BODY_MAX_LENGTH}
            onChangeText={setFeedbackBody}
          />
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {`${feedbackBodyTrimmed.length} / ${FEEDBACK_BODY_MAX_LENGTH} · минимум ${FEEDBACK_BODY_MIN_LENGTH}`}
          </Text>
          <Button mode="contained" loading={feedbackSending} disabled={!canSendFeedback} onPress={() => void onSendFeedback()}>
            Отправить
          </Button>

          <Divider />
          <Text variant="titleSmall" style={{ color: theme.colors.onSurface }}>
            Мои сообщения
          </Text>
          {feedbackLoading ? <ActivityIndicator /> : null}
          {!feedbackLoading && feedbackHistory.length === 0 ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Пока нет отправленных сообщений.
            </Text>
          ) : null}
          {feedbackHistory.map((item) => (
            <View key={item.id} style={styles.feedbackItem}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                {item.subject}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {new Date(item.createdAt).toLocaleString('ru-RU')} ·{' '}
                {item.archivedAt ? 'в архиве' : item.readAt ? 'прочитано' : 'новое'}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurface }}>
                {item.body}
              </Text>
            </View>
          ))}
        </View>
      ) : tab === 'account' ? (
        <View style={styles.block}>
          <View style={styles.pushRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="titleSmall" style={{ color: theme.colors.onSurface }}>
                Push-уведомления
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {Platform.OS === 'android'
                  ? 'Системные уведомления в фоне, по галочкам жёлтый/зелёный у лотерей. Разрешение запрашивается при включении.'
                  : 'Пока только Android. iOS — в бэклоге.'}
              </Text>
            </View>
            <Switch value={pushEnabled} disabled={pushBusy || Platform.OS !== 'android' || isExpoGo()} onValueChange={(v) => void onTogglePush(v)} />
          </View>
          {isExpoGo() ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Сейчас Expo Go — Push и «Тест Push» недоступны. Нужен native APK с google-services.json.
            </Text>
          ) : null}
          {isSuperAdminRole(user?.role) ? (
            <Button
              mode="outlined"
              loading={testPushBusy}
              disabled={testPushBusy || Platform.OS !== 'android'}
              onPress={() => {
                void (async () => {
                  setTestPushBusy(true);
                  setError(null);
                  try {
                    if (isExpoGo()) {
                      throw new Error('Тест Push только в native APK.');
                    }
                    await ensureNativePushReadyForTest(token);
                    setPushEnabledLocal(true);
                    const me = await fetchMe(token);
                    setUser(me);
                    const { sent, requestedAtMsk } = await requestTestPush(token);
                    showToast({
                      title: 'Тест Push',
                      message: `Отправлено на ${sent} устр. · ${requestedAtMsk} (МСК)`,
                      kind: 'green',
                    });
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Не удалось отправить тест Push');
                  } finally {
                    setTestPushBusy(false);
                  }
                })();
              }}
            >
              Тест Push
            </Button>
          ) : null}
          <Divider />
          <TextInput
            label={`Шанс на сумму, ₽ (${ODDS_BUDGET_RUB_MIN}…${ODDS_BUDGET_RUB_MAX})`}
            keyboardType="numeric"
            value={String(oddsBudgetRub)}
            onChangeText={(t) => {
              const n = Number(t.replace(/\s/g, ''));
              if (Number.isFinite(n)) setOddsBudgetLocal(Math.round(n));
            }}
          />
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {`Бюджет для колонки «Шанс на ${oddsBudgetRub.toLocaleString('ru-RU')} ₽». Если сумма ≤ цены билета — показывается шанс за 1 билет.`}
          </Text>
          <Button
            mode="contained"
            loading={oddsBudgetBusy}
            disabled={oddsBudgetBusy || oddsBudgetRub === (user?.oddsBudgetRub ?? ODDS_BUDGET_RUB)}
            onPress={() => {
              void (async () => {
                if (oddsBudgetRub < ODDS_BUDGET_RUB_MIN || oddsBudgetRub > ODDS_BUDGET_RUB_MAX) {
                  setError(`Сумма должна быть от ${ODDS_BUDGET_RUB_MIN} до ${ODDS_BUDGET_RUB_MAX} ₽`);
                  return;
                }
                setOddsBudgetBusy(true);
                setError(null);
                try {
                  const { oddsBudgetRub: savedBudget } = await setOddsBudgetRub(token, oddsBudgetRub);
                  if (user) setUser({ ...user, oddsBudgetRub: savedBudget });
                  setOddsBudgetLocal(savedBudget);
                  showToast({
                    title: 'Сохранено',
                    message: `Шанс считается на ${savedBudget.toLocaleString('ru-RU')} ₽`,
                    kind: 'green',
                  });
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Не удалось сохранить сумму');
                } finally {
                  setOddsBudgetBusy(false);
                }
              })();
            }}
          >
            Сохранить сумму шанса
          </Button>
          <Divider />
          <TextInput label="Текущий пароль" secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} />
          <TextInput label="Новый пароль" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
          <TextInput label="Подтверждение" secureTextEntry value={newPasswordConfirm} onChangeText={setNewPasswordConfirm} />
          <Button mode="contained" onPress={() => void onChangePassword()}>
            Сменить пароль
          </Button>
          <Button mode="outlined" textColor="#e0362b" onPress={onLogout}>
            Выйти
          </Button>
        </View>
      ) : (
        <View style={styles.block}>
          <Text variant="bodySmall" style={styles.hint}>
            Пороги и уведомления индивидуально. При скрытии на главной notify выключаются.
          </Text>

          <Text variant="titleSmall" style={{ color: theme.colors.onSurface }}>
            Уведомления для всех лотерей
          </Text>
          <Checkbox.Item
            label="Всем — жёлтый"
            status={yellowMaster === true ? 'checked' : yellowMaster === 'indeterminate' ? 'indeterminate' : 'unchecked'}
            onPress={() => setAllNotify('notifyYellow', yellowMaster !== true)}
          />
          <Checkbox.Item
            label="Всем — зелёный"
            status={greenMaster === true ? 'checked' : greenMaster === 'indeterminate' ? 'indeterminate' : 'unchecked'}
            onPress={() => setAllNotify('notifyGreen', greenMaster !== true)}
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {codes.map((code) => (
              <Button key={code} mode={selectedCode === code ? 'contained' : 'outlined'} compact onPress={() => setSelectedCode(code)}>
                {draft[code]?.name ?? code}
              </Button>
            ))}
          </ScrollView>

          {selected ? (
            <View style={styles.block}>
              <Checkbox.Item
                label="Скрыть на главной"
                status={selected.hiddenOnHome ? 'checked' : 'unchecked'}
                onPress={() => patchSelected({ hiddenOnHome: !selected.hiddenOnHome })}
              />
              <TextInput
                label="Мин. суперприз (жёлтый)"
                keyboardType="numeric"
                value={String(selected.minThreshold)}
                onChangeText={(t) => {
                  const n = Number(t.replace(/\s/g, ''));
                  if (Number.isFinite(n)) patchSelected({ minThreshold: n });
                }}
              />
              <Checkbox.Item
                label="Уведомлять (жёлтый)"
                status={selected.notifyYellow ? 'checked' : 'unchecked'}
                onPress={() => patchSelected({ notifyYellow: !selected.notifyYellow })}
              />
              <TextInput
                label="Желаемый суперприз (зелёный)"
                keyboardType="numeric"
                value={String(selected.desiredThreshold)}
                onChangeText={(t) => {
                  const n = Number(t.replace(/\s/g, ''));
                  if (Number.isFinite(n)) patchSelected({ desiredThreshold: n });
                }}
              />
              <Checkbox.Item
                label="Уведомлять (зелёный)"
                status={selected.notifyGreen ? 'checked' : 'unchecked'}
                onPress={() => patchSelected({ notifyGreen: !selected.notifyGreen })}
              />
            </View>
          ) : null}

          <Divider />
          <View style={styles.actions}>
            <Button mode="contained" disabled={!dirty} loading={saving} onPress={() => void onSaveSettings()}>
              Сохранить
            </Button>
            <Button mode="outlined" disabled={!dirty || saving} onPress={() => setDraft(cloneSettings(Object.values(saved)))}>
              Отменить
            </Button>
            <Button mode="text" disabled={saving} onPress={onResetDefaults}>
              Сбросить по умолчанию
            </Button>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  guest: { flex: 1, padding: 20, gap: 12, justifyContent: 'center' },
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  title: { fontWeight: '700' },
  hint: { opacity: 0.7 },
  error: { color: '#e0362b' },
  block: { gap: 10 },
  pushRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chips: { gap: 8, paddingVertical: 4 },
  actions: { gap: 8 },
  feedbackItem: { gap: 2, paddingVertical: 6 },
});
