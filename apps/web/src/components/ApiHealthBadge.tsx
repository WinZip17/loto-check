import { useEffect, useState } from 'react';
import { Badge, Group, Text, Tooltip } from '@mantine/core';
import { fetchHealth } from '@/api/endpoints';

type HealthState = 'loading' | 'ok' | 'error';

export function ApiHealthBadge() {
  const [state, setState] = useState<HealthState>('loading');
  const [detail, setDetail] = useState('Проверяем API…');

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const health = await fetchHealth();
        if (cancelled) return;
        if (health.status === 'ok') {
          setState('ok');
          setDetail('API доступен');
        } else {
          setState('error');
          setDetail(`Статус API: ${health.status}`);
        }
      } catch (error) {
        if (cancelled) return;
        setState('error');
        setDetail(error instanceof Error ? error.message : 'Не удалось связаться с API');
      }
    }

    void check();
    const id = window.setInterval(() => void check(), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const color = state === 'ok' ? 'teal' : state === 'loading' ? 'gray' : 'red';
  const label = state === 'ok' ? 'онлайн' : state === 'loading' ? 'загрузка' : 'офлайн';

  return (
    <Tooltip label={detail} withArrow>
      <Badge color={color} variant="dot" size="lg">
        <Group gap={6} wrap="nowrap">
          <Text span size="sm">
            {label}
          </Text>
        </Group>
      </Badge>
    </Tooltip>
  );
}
