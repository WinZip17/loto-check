import { useCallback, useEffect, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Group,
  Loader,
  Modal,
  Select,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  adminArchiveFeedback,
  adminDeleteFeedback,
  adminFetchFeedback,
  adminMarkFeedbackRead,
} from '@/api/endpoints';
import type { AdminFeedbackMessage, FeedbackFilter } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';
import { formatDateTime } from '@/utils/format';
import { isSuperAdminRole } from '@/utils/roles';

function IconEye({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconArchive({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="4" width="18" height="4" rx="1" />
      <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
      <path d="M10 12h4" />
    </svg>
  );
}

function IconTrash({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function statusBadge(item: AdminFeedbackMessage) {
  if (item.archivedAt) {
    return <Badge color="gray">В архиве</Badge>;
  }
  if (item.readAt) {
    return (
      <Badge color="teal" variant="light">
        Прочитано
      </Badge>
    );
  }
  return (
    <Badge color="yellow" variant="light">
      Новое
    </Badge>
  );
}

export function AdminFeedbackPage() {
  const token = useAuthStore((s) => s.token)!;
  const user = useAuthStore((s) => s.user);
  const superAdmin = isSuperAdminRole(user?.role);

  const [items, setItems] = useState<AdminFeedbackMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FeedbackFilter>('active');
  const [sort, setSort] = useState<'asc' | 'desc'>('desc');
  const [selected, setSelected] = useState<AdminFeedbackMessage | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await adminFetchFeedback(token, { filter, sort }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить сообщения');
    } finally {
      setLoading(false);
    }
  }, [token, filter, sort]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function openMessage(item: AdminFeedbackMessage) {
    setSelected(item);
    if (item.readAt) return;
    try {
      const updated = await adminMarkFeedbackRead(token, item.id);
      setSelected(updated);
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось отметить прочитанным',
        color: 'red',
      });
    }
  }

  async function archive(item: AdminFeedbackMessage) {
    setBusyId(item.id);
    try {
      const updated = await adminArchiveFeedback(token, item.id);
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setSelected((prev) => (prev?.id === updated.id ? updated : prev));
      notifications.show({ title: 'В архиве', message: item.subject, color: 'teal' });
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось архивировать',
        color: 'red',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(item: AdminFeedbackMessage) {
    if (!window.confirm(`Удалить сообщение «${item.subject}» безвозвратно?`)) return;
    setBusyId(item.id);
    try {
      await adminDeleteFeedback(token, item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setSelected((prev) => (prev?.id === item.id ? null : prev));
      notifications.show({ title: 'Удалено', message: item.subject, color: 'teal' });
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось удалить',
        color: 'red',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Stack gap="md">
      <div>
        <Title order={3}>Обратная связь</Title>
        <Text size="sm" c="dimmed" mt={4}>
          Сообщения зарегистрированных пользователей. «Архивировать» доступно после просмотра. Удаление — только super_admin.
        </Text>
      </div>

      <Group gap="sm" align="flex-end">
        <Select
          label="Фильтр"
          value={filter}
          onChange={(v) => v && setFilter(v as FeedbackFilter)}
          data={[
            { value: 'active', label: 'Активные' },
            { value: 'archived', label: 'Архив' },
            { value: 'all', label: 'Все' },
          ]}
          w={180}
        />
        <Select
          label="Сортировка"
          value={sort}
          onChange={(v) => v && setSort(v as 'asc' | 'desc')}
          data={[
            { value: 'desc', label: 'Сначала новые' },
            { value: 'asc', label: 'Сначала старые' },
          ]}
          w={200}
        />
        <Button variant="default" onClick={() => void reload()} loading={loading}>
          Обновить
        </Button>
      </Group>

      {error ? <Alert color="red">{error}</Alert> : null}
      {loading ? <Loader size="sm" color="teal" /> : null}

      {!loading && items.length === 0 ? (
        <Text size="sm" c="dimmed">
          Сообщений нет.
        </Text>
      ) : null}

      {items.length > 0 ? (
        <Table.ScrollContainer minWidth={900} type="native" style={{ border: '1px solid var(--mantine-color-gray-3)', borderRadius: 4 }}>
          <Table verticalSpacing="xs" horizontalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Дата</Table.Th>
                <Table.Th>Email</Table.Th>
                <Table.Th>Тема</Table.Th>
                <Table.Th>Статус</Table.Th>
                <Table.Th w={120}>Действия</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {items.map((item) => (
                <Table.Tr key={item.id}>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>
                    <Text size="xs">{formatDateTime(item.createdAt)}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs">{item.userEmail || '—'}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" lineClamp={1} title={item.subject}>
                      {item.subject}
                    </Text>
                  </Table.Td>
                  <Table.Td>{statusBadge(item)}</Table.Td>
                  <Table.Td>
                    <Group gap={4} wrap="nowrap">
                      <Tooltip label="Просмотреть">
                        <ActionIcon variant="subtle" color="teal" size="sm" aria-label="Просмотреть" onClick={() => void openMessage(item)}>
                          <IconEye />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label={item.readAt ? 'Архивировать' : 'Сначала прочитайте'}>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          size="sm"
                          aria-label="Архивировать"
                          disabled={!item.readAt || Boolean(item.archivedAt) || busyId === item.id}
                          onClick={() => void archive(item)}
                        >
                          <IconArchive />
                        </ActionIcon>
                      </Tooltip>
                      {superAdmin ? (
                        <Tooltip label="Удалить">
                          <ActionIcon
                            variant="subtle"
                            color="red"
                            size="sm"
                            aria-label="Удалить"
                            loading={busyId === item.id}
                            onClick={() => void remove(item)}
                          >
                            <IconTrash />
                          </ActionIcon>
                        </Tooltip>
                      ) : null}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      ) : null}

      <Modal opened={selected !== null} onClose={() => setSelected(null)} title={selected?.subject ?? ''} size="lg">
        {selected ? (
          <Stack gap="sm">
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                {selected.userEmail} · {formatDateTime(selected.createdAt)}
              </Text>
              {statusBadge(selected)}
            </Group>
            <Text size="sm" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {selected.body}
            </Text>
            <Group justify="flex-end">
              {selected.readAt && !selected.archivedAt ? (
                <Button variant="light" color="gray" loading={busyId === selected.id} onClick={() => void archive(selected)}>
                  Архивировать
                </Button>
              ) : null}
              {superAdmin ? (
                <Button variant="light" color="red" loading={busyId === selected.id} onClick={() => void remove(selected)}>
                  Удалить
                </Button>
              ) : null}
              <Button variant="default" onClick={() => setSelected(null)}>
                Закрыть
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}
