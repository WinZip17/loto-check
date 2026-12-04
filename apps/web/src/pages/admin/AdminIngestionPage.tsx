import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, NumberInput, Stack, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Navigate } from 'react-router-dom';
import { adminFetchIngestionConfig, adminRunIngestion, adminSaveIngestionConfig } from '@/api/endpoints';
import type { IngestionConfig } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';
import { isSuperAdminRole } from '@/utils/roles';

export function AdminIngestionPage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const [config, setConfig] = useState<IngestionConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    void (async () => {
      setLoading(true);
      try {
        setConfig(await adminFetchIngestionConfig(token));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  if (!user || !isSuperAdminRole(user.role)) {
    return <Navigate to="/admin/users" replace />;
  }

  async function onSave() {
    if (!token || !config) return;
    setSaving(true);
    try {
      const updated = await adminSaveIngestionConfig(token, {
        url: config.url,
        timeToDrawUrl: config.timeToDrawUrl,
        intervalSeconds: config.intervalSeconds,
        retryDelaySeconds: config.retryDelaySeconds,
        enabled: config.enabled,
        timeoutMs: config.timeoutMs,
        goslotoPartner: config.goslotoPartner,
      });
      setConfig(updated);
      notifications.show({ title: 'Сохранено', message: 'Конфиг ingestion обновлён', color: 'teal' });
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось сохранить',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  }

  async function onRun() {
    if (!token) return;
    setRunning(true);
    try {
      await adminRunIngestion(token);
      notifications.show({ title: 'Готово', message: 'Опрос Stoloto выполнен', color: 'teal' });
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось запустить опрос',
        color: 'red',
      });
    } finally {
      setRunning(false);
    }
  }

  return (
    <Stack>
      <Title order={3}>Ingestion</Title>
      {error ? <Alert color="red">{error}</Alert> : null}

      <Button color="teal" loading={running} onClick={() => void onRun()} maw={280}>
        Обновить лотереи
      </Button>

      {config ? (
        <Stack maw={640}>
          <Alert color="gray">Источник: {config.source}</Alert>
          <TextInput
            label="URL info-new"
            value={config.url}
            disabled={loading}
            onChange={(e) => setConfig({ ...config, url: e.currentTarget.value })}
          />
          <TextInput
            label="URL time-to-draw"
            value={config.timeToDrawUrl}
            disabled={loading}
            onChange={(e) => setConfig({ ...config, timeToDrawUrl: e.currentTarget.value })}
          />
          <TextInput
            label="gosloto-partner (STOLOTO_GOSLOTO_PARTNER)"
            description="Заголовок для QRATOR. Пустое значение в БД — fallback из env / дефолт."
            value={config.goslotoPartner}
            disabled={loading}
            onChange={(e) => setConfig({ ...config, goslotoPartner: e.currentTarget.value })}
          />
          <NumberInput
            label="Интервал (сек)"
            value={config.intervalSeconds}
            min={5}
            disabled={loading}
            onChange={(v) => typeof v === 'number' && setConfig({ ...config, intervalSeconds: v })}
          />
          <NumberInput
            label="Пауза после ошибки (сек)"
            value={config.retryDelaySeconds}
            min={1}
            disabled={loading}
            onChange={(v) => typeof v === 'number' && setConfig({ ...config, retryDelaySeconds: v })}
          />
          <NumberInput
            label="Timeout (мс)"
            value={config.timeoutMs}
            min={1000}
            disabled={loading}
            onChange={(v) => typeof v === 'number' && setConfig({ ...config, timeoutMs: v })}
          />
          <Checkbox
            label="Включено"
            checked={config.enabled}
            disabled={loading}
            onChange={(e) => setConfig({ ...config, enabled: e.currentTarget.checked })}
          />
          <Button color="teal" loading={saving || loading} onClick={() => void onSave()}>
            Сохранить конфиг
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
