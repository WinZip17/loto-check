import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Checkbox, Group, Loader, Modal, NumberInput, Select, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { USER_ROLES, UserRole, validateUserLotteryThresholds } from '@loto/shared';
import {
  adminDeleteUser,
  adminFetchUserSettings,
  adminFetchUsers,
  adminSaveUserSettings,
  adminSetUserBlocked,
  adminUpdateUser,
} from '@/api/endpoints';
import type { AdminUser, UserLotterySetting } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';
import { isSuperAdminRole } from '@/utils/roles';

export function AdminUsersPage() {
  const token = useAuthStore((s) => s.token)!;
  const me = useAuthStore((s) => s.user)!;
  const superAdmin = isSuperAdminRole(me.role);

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [settingsUser, setSettingsUser] = useState<AdminUser | null>(null);
  const [settings, setSettings] = useState<UserLotterySetting[]>([]);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);

  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<string>(UserRole.User);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await adminFetchUsers(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function toggleBlock(user: AdminUser) {
    try {
      await adminSetUserBlocked(token, user.id, !user.isBlocked);
      notifications.show({
        title: user.isBlocked ? 'Разблокирован' : 'Заблокирован',
        message: user.email,
        color: 'teal',
      });
      await reload();
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось изменить статус',
        color: 'red',
      });
    }
  }

  async function openSettings(user: AdminUser) {
    setSettingsUser(user);
    setSettingsLoading(true);
    try {
      setSettings(await adminFetchUserSettings(token, user.id));
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось загрузить настройки',
        color: 'red',
      });
      setSettingsUser(null);
    } finally {
      setSettingsLoading(false);
    }
  }

  async function saveSettings() {
    if (!settingsUser) {
      return;
    }
    for (const item of settings) {
      const msg = validateUserLotteryThresholds({
        absoluteMinPrize: item.absoluteMinPrize,
        minThreshold: item.minThreshold,
        desiredThreshold: item.desiredThreshold,
      });
      if (msg) {
        notifications.show({ title: item.name, message: msg, color: 'red' });
        return;
      }
    }
    setSettingsSaving(true);
    try {
      const updated = await adminSaveUserSettings(
        token,
        settingsUser.id,
        settings.map((s) => ({
          lotteryCode: s.lotteryCode,
          minThreshold: s.minThreshold,
          desiredThreshold: s.desiredThreshold,
          notifyYellow: s.notifyYellow,
          notifyGreen: s.notifyGreen,
          hiddenOnHome: s.hiddenOnHome,
        })),
      );
      setSettings(updated);
      notifications.show({ title: 'Сохранено', message: 'Настройки обновлены', color: 'teal' });
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось сохранить',
        color: 'red',
      });
    } finally {
      setSettingsSaving(false);
    }
  }

  function openEdit(user: AdminUser) {
    setEditUser(user);
    setEditEmail(user.email);
    setEditRole(user.role);
  }

  async function saveEdit() {
    if (!editUser) {
      return;
    }
    try {
      await adminUpdateUser(token, editUser.id, { email: editEmail, role: editRole });
      notifications.show({ title: 'Сохранено', message: editEmail, color: 'teal' });
      setEditUser(null);
      await reload();
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось сохранить',
        color: 'red',
      });
    }
  }

  async function removeUser(user: AdminUser) {
    if (!window.confirm(`Удалить пользователя ${user.email}?`)) {
      return;
    }
    try {
      await adminDeleteUser(token, user.id);
      notifications.show({ title: 'Удалён', message: user.email, color: 'teal' });
      await reload();
    } catch (err) {
      notifications.show({
        title: 'Ошибка',
        message: err instanceof Error ? err.message : 'Не удалось удалить',
        color: 'red',
      });
    }
  }

  if (loading) {
    return <Loader color="teal" />;
  }

  return (
    <Stack>
      <Title order={3}>Пользователи</Title>
      {error ? <Alert color="red">{error}</Alert> : null}

      <Table.ScrollContainer minWidth={720}>
        <Table withTableBorder withColumnBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Email</Table.Th>
              <Table.Th>Роль</Table.Th>
              <Table.Th>Статус</Table.Th>
              <Table.Th>Действия</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users.map((user) => {
              const privileged = user.role === UserRole.Admin || user.role === UserRole.SuperAdmin;
              return (
                <Table.Tr key={user.id}>
                  <Table.Td>{user.email}</Table.Td>
                  <Table.Td>{user.role}</Table.Td>
                  <Table.Td>{user.isBlocked ? <Badge color="red">Заблокирован</Badge> : <Badge color="teal">Активен</Badge>}</Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <Button size="xs" variant="light" onClick={() => void openSettings(user)}>
                        Настройки
                      </Button>
                      {!privileged ? (
                        <Button size="xs" color={user.isBlocked ? 'teal' : 'orange'} variant="light" onClick={() => void toggleBlock(user)}>
                          {user.isBlocked ? 'Разблок.' : 'Блок.'}
                        </Button>
                      ) : null}
                      {superAdmin ? (
                        <>
                          <Button size="xs" variant="default" onClick={() => openEdit(user)}>
                            Изменить
                          </Button>
                          {user.id !== me.id ? (
                            <Button size="xs" color="red" variant="light" onClick={() => void removeUser(user)}>
                              Удалить
                            </Button>
                          ) : null}
                        </>
                      ) : null}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <Modal
        opened={Boolean(settingsUser)}
        onClose={() => setSettingsUser(null)}
        title={settingsUser ? `Настройки: ${settingsUser.email}` : 'Настройки'}
        size="lg"
      >
        {settingsLoading ? (
          <Loader color="teal" />
        ) : (
          <Stack>
            {settings.map((item, index) => (
              <Stack key={item.lotteryCode} gap="xs" p="sm" style={{ border: '1px solid var(--loto-border)', borderRadius: 8 }}>
                <Text fw={600}>{item.name}</Text>
                <NumberInput
                  label="Мин. суперприз"
                  value={item.minThreshold}
                  disabled={!superAdmin}
                  thousandSeparator=" "
                  onChange={(v) => {
                    if (typeof v !== 'number') return;
                    setSettings((prev) => prev.map((s, i) => (i === index ? { ...s, minThreshold: v } : s)));
                  }}
                />
                <NumberInput
                  label="Желаемый суперприз"
                  value={item.desiredThreshold}
                  disabled={!superAdmin}
                  thousandSeparator=" "
                  onChange={(v) => {
                    if (typeof v !== 'number') return;
                    setSettings((prev) => prev.map((s, i) => (i === index ? { ...s, desiredThreshold: v } : s)));
                  }}
                />
                <Checkbox
                  label="Уведомлять (жёлтый)"
                  checked={item.notifyYellow}
                  disabled={!superAdmin}
                  onChange={(e) => setSettings((prev) => prev.map((s, i) => (i === index ? { ...s, notifyYellow: e.currentTarget.checked } : s)))}
                />
                <Checkbox
                  label="Уведомлять (зелёный)"
                  checked={item.notifyGreen}
                  disabled={!superAdmin}
                  onChange={(e) => setSettings((prev) => prev.map((s, i) => (i === index ? { ...s, notifyGreen: e.currentTarget.checked } : s)))}
                />
                <Checkbox
                  label="Скрыть на главной"
                  checked={item.hiddenOnHome}
                  disabled={!superAdmin}
                  onChange={(e) => {
                    const hidden = e.currentTarget.checked;
                    setSettings((prev) =>
                      prev.map((s, i) =>
                        i === index
                          ? {
                              ...s,
                              hiddenOnHome: hidden,
                              ...(hidden ? { notifyYellow: false, notifyGreen: false } : {}),
                            }
                          : s,
                      ),
                    );
                  }}
                />
              </Stack>
            ))}
            {superAdmin ? (
              <Button color="teal" loading={settingsSaving} onClick={() => void saveSettings()}>
                Сохранить настройки
              </Button>
            ) : (
              <Text size="sm" c="dimmed">
                Редактирование доступно только супер-администратору
              </Text>
            )}
          </Stack>
        )}
      </Modal>

      <Modal opened={Boolean(editUser)} onClose={() => setEditUser(null)} title="Изменить пользователя">
        <Stack>
          <TextInput label="Email" value={editEmail} onChange={(e) => setEditEmail(e.currentTarget.value)} />
          <Select
            label="Роль"
            data={USER_ROLES.map((r) => ({ value: r, label: r }))}
            value={editRole}
            onChange={(v) => v && setEditRole(v)}
            allowDeselect={false}
          />
          <Button color="teal" onClick={() => void saveEdit()}>
            Сохранить
          </Button>
        </Stack>
      </Modal>
    </Stack>
  );
}
