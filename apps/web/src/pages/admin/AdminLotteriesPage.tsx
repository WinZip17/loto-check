import { memo, useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Checkbox,
  Group,
  Loader,
  Modal,
  NumberInput,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { ODDS_BUDGET_RUB, ODDS_HINT_FIELD_MAX_LENGTH, ODDS_HINT_LINES_MAX, type OddsHintLine } from '@loto/shared';
import { Navigate } from 'react-router-dom';
import { adminFetchLotteries, adminSaveLotteries } from '@/api/endpoints';
import type { AdminLottery } from '@/api/types';
import { useAuthStore } from '@/stores/authStore';
import { formatRub } from '@/utils/format';
import { isAdminRole, isSuperAdminRole } from '@/utils/roles';

function IconPencil({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function IconDeviceFloppy({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
      <path d="M17 21v-8H7v8" />
      <path d="M7 3v5h8" />
    </svg>
  );
}

function IconX({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function dash(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

export function AdminLotteriesPage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const superAdmin = isSuperAdminRole(user?.role);

  const [items, setItems] = useState<AdminLottery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlyReady, setOnlyReady] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    void (async () => {
      setLoading(true);
      try {
        setItems(await adminFetchLotteries(token));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const visible = useMemo(() => (onlyReady ? items.filter((i) => i.isReady) : items), [items, onlyReady]);

  if (!user || !isAdminRole(user.role)) {
    return <Navigate to="/" replace />;
  }

  async function saveOne(draft: AdminLottery): Promise<void> {
    if (!token) return;
    const updated = await adminSaveLotteries(token, [
      {
        stolotoName: draft.stolotoName,
        name: draft.name,
        stolotoGameUrl: draft.stolotoGameUrl,
        oddsDenominator: draft.oddsDenominator,
        oddsHintLines: draft.oddsHintLines,
        absoluteMinPrize: draft.absoluteMinPrize,
        minThreshold: draft.minThreshold,
        desiredThreshold: draft.desiredThreshold,
        ...(superAdmin ? { isReady: draft.isReady } : {}),
      },
    ]);
    setItems(updated);
    setEditingName(null);
    notifications.show({
      title: 'Сохранено',
      message: draft.name?.trim() || draft.stolotoName,
      color: 'teal',
    });
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={3}>Лотереи</Title>
          <Text size="sm" c="dimmed" mt={4}>
            Редактирование по одной строке. stolotoName = внутренний code. Шанс — число N (1:N на билет); 0 = динамический (на сайте «—»). «Шанс на
            сумму ₽» на клиенте считается от цены билета и бюджета пользователя (гости — {ODDS_BUDGET_RUB.toLocaleString('ru-RU')} ₽).
            {!superAdmin ? ' Менять isReady может только супер-админ.' : ''}
          </Text>
        </div>
        <Switch label="Только готовые" checked={onlyReady} onChange={(e) => setOnlyReady(e.currentTarget.checked)} />
      </Group>

      {error ? <Alert color="red">{error}</Alert> : null}
      {loading ? <Loader color="teal" size="sm" /> : null}

      <Table.ScrollContainer
        minWidth={1400}
        mah="calc(100vh - 220px)"
        type="native"
        style={{ border: '1px solid var(--mantine-color-gray-3)', borderRadius: 4 }}
      >
        <Table withTableBorder={false} withColumnBorders verticalSpacing="xs" horizontalSpacing="xs">
          <Table.Thead
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 2,
              background: 'var(--mantine-color-body)',
              boxShadow: '0 1px 0 var(--mantine-color-gray-3)',
            }}
          >
            <Table.Tr>
              <Table.Th w={56} />
              <Table.Th>code / Stoloto</Table.Th>
              <Table.Th>Статус</Table.Th>
              <Table.Th>Суперприз</Table.Th>
              <Table.Th>Билет</Table.Th>
              <Table.Th>Название</Table.Th>
              <Table.Th>URL На Столото</Table.Th>
              <Table.Th>Шанс N (1:N)</Table.Th>
              <Table.Th>absMin</Table.Th>
              <Table.Th>min</Table.Th>
              <Table.Th>desired</Table.Th>
              <Table.Th>Ready</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {visible.map((row) =>
              editingName === row.stolotoName ? (
                <LotteryRowEditor
                  key={row.stolotoName}
                  initial={row}
                  superAdmin={superAdmin}
                  onCancel={() => setEditingName(null)}
                  onSave={saveOne}
                />
              ) : (
                <LotteryRowReadonly
                  key={row.stolotoName}
                  row={row}
                  disabled={loading || editingName !== null}
                  onEdit={() => setEditingName(row.stolotoName)}
                />
              ),
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

const LotteryRowReadonly = memo(function LotteryRowReadonly({ row, disabled, onEdit }: { row: AdminLottery; disabled: boolean; onEdit: () => void }) {
  return (
    <Table.Tr style={row.isReady ? { background: 'color-mix(in srgb, var(--mantine-color-teal-6) 22%, transparent)' } : undefined}>
      <Table.Td>
        <Tooltip label="Редактировать">
          <ActionIcon variant="subtle" color="teal" size="sm" disabled={disabled} aria-label="Редактировать" onClick={onEdit}>
            <IconPencil />
          </ActionIcon>
        </Tooltip>
      </Table.Td>
      <Table.Td>
        <Text size="sm" ff="monospace" fw={600}>
          {row.stolotoName}
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{dash(row.status)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{formatRub(row.superPrize)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{formatRub(row.betCost)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm">{dash(row.name)}</Text>
      </Table.Td>
      <Table.Td maw={220}>
        <Text size="xs" lineClamp={1} title={row.stolotoGameUrl ?? undefined}>
          {dash(row.stolotoGameUrl)}
        </Text>
      </Table.Td>
      <Table.Td>
        <Group gap={4} wrap="nowrap">
          <Text size="xs" ff="monospace">
            {dash(row.oddsDenominator)}
          </Text>
          {row.oddsHintLines && row.oddsHintLines.length > 0 ? (
            <Badge size="xs" variant="light" color="gray">
              {row.oddsHintLines.length} поясн.
            </Badge>
          ) : null}
        </Group>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{dash(row.absoluteMinPrize)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{dash(row.minThreshold)}</Text>
      </Table.Td>
      <Table.Td>
        <Text size="xs">{dash(row.desiredThreshold)}</Text>
      </Table.Td>
      <Table.Td>
        {row.isReady ? (
          <Badge color="teal" size="sm">
            да
          </Badge>
        ) : (
          <Badge color="gray" size="sm">
            нет
          </Badge>
        )}
      </Table.Td>
    </Table.Tr>
  );
});

function LotteryRowEditor({
  initial,
  superAdmin,
  onCancel,
  onSave,
}: {
  initial: AdminLottery;
  superAdmin: boolean;
  onCancel: () => void;
  onSave: (draft: AdminLottery) => Promise<void>;
}) {
  const [draft, setDraft] = useState<AdminLottery>({
    ...initial,
    oddsHintLines: initial.oddsHintLines ?? null,
  });
  const [saving, setSaving] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const required = draft.isReady;
  const hintCount = draft.oddsHintLines?.length ?? 0;

  function patch(partial: Partial<AdminLottery>) {
    setDraft((prev) => ({ ...prev, ...partial }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(draft);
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

  return (
    <>
      <Table.Tr style={{ background: 'color-mix(in srgb, var(--mantine-color-yellow-6) 22%, transparent)' }}>
        <Table.Td>
          <Group gap={4} wrap="nowrap">
            <Tooltip label="Сохранить">
              <ActionIcon variant="filled" color="teal" size="sm" loading={saving} aria-label="Сохранить" onClick={() => void handleSave()}>
                <IconDeviceFloppy />
              </ActionIcon>
            </Tooltip>
            <Tooltip label="Отмена">
              <ActionIcon variant="subtle" color="gray" size="sm" disabled={saving} aria-label="Отмена" onClick={onCancel}>
                <IconX />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Table.Td>
        <Table.Td>
          <Text size="sm" ff="monospace" fw={600}>
            {draft.stolotoName}
          </Text>
        </Table.Td>
        <Table.Td>
          <Text size="xs">{dash(draft.status)}</Text>
        </Table.Td>
        <Table.Td>
          <Text size="xs">{formatRub(draft.superPrize)}</Text>
        </Table.Td>
        <Table.Td>
          <Text size="xs">{formatRub(draft.betCost)}</Text>
        </Table.Td>
        <Table.Td miw={140}>
          <TextInput
            size="xs"
            value={draft.name ?? ''}
            required={required}
            disabled={saving}
            onChange={(e) => patch({ name: e.currentTarget.value || null })}
          />
        </Table.Td>
        <Table.Td miw={180}>
          <TextInput
            size="xs"
            value={draft.stolotoGameUrl ?? ''}
            required={required}
            disabled={saving}
            onChange={(e) => patch({ stolotoGameUrl: e.currentTarget.value || null })}
          />
        </Table.Td>
        <Table.Td miw={160}>
          <Stack gap={4}>
            <NumberInput
              size="xs"
              hideControls
              value={draft.oddsDenominator ?? ''}
              required={required}
              disabled={saving}
              min={0}
              placeholder="709000 или 0"
              onChange={(v) => patch({ oddsDenominator: typeof v === 'number' ? v : v === '' ? null : Number(v) })}
            />
            <Button size="compact-xs" variant="light" color="gray" disabled={saving} onClick={() => setHintsOpen(true)}>
              Пояснение шансов{hintCount > 0 ? ` (${hintCount})` : ''}
            </Button>
          </Stack>
        </Table.Td>
        <Table.Td miw={100}>
          <NumberInput
            size="xs"
            hideControls
            value={draft.absoluteMinPrize ?? ''}
            required={required}
            disabled={saving}
            min={0}
            onChange={(v) => patch({ absoluteMinPrize: typeof v === 'number' ? v : v === '' ? null : Number(v) })}
          />
        </Table.Td>
        <Table.Td miw={100}>
          <NumberInput
            size="xs"
            hideControls
            value={draft.minThreshold ?? ''}
            required={required}
            disabled={saving}
            min={0}
            onChange={(v) => patch({ minThreshold: typeof v === 'number' ? v : v === '' ? null : Number(v) })}
          />
        </Table.Td>
        <Table.Td miw={100}>
          <NumberInput
            size="xs"
            hideControls
            value={draft.desiredThreshold ?? ''}
            required={required}
            disabled={saving}
            min={0}
            onChange={(v) => patch({ desiredThreshold: typeof v === 'number' ? v : v === '' ? null : Number(v) })}
          />
        </Table.Td>
        <Table.Td>
          {superAdmin ? (
            <Checkbox checked={draft.isReady} disabled={saving} onChange={(e) => patch({ isReady: e.currentTarget.checked })} aria-label="isReady" />
          ) : draft.isReady ? (
            <Badge color="teal" size="sm">
              да
            </Badge>
          ) : (
            <Badge color="gray" size="sm">
              нет
            </Badge>
          )}
        </Table.Td>
      </Table.Tr>

      <OddsHintLinesModal
        opened={hintsOpen}
        lines={draft.oddsHintLines}
        onClose={() => setHintsOpen(false)}
        onApply={(lines) => {
          patch({ oddsHintLines: lines });
          setHintsOpen(false);
        }}
      />
    </>
  );
}

function OddsHintLinesModal({
  opened,
  lines,
  onClose,
  onApply,
}: {
  opened: boolean;
  lines: OddsHintLine[] | null;
  onClose: () => void;
  onApply: (lines: OddsHintLine[] | null) => void;
}) {
  const [rows, setRows] = useState<OddsHintLine[]>([{ label: '', odds: '' }]);

  useEffect(() => {
    if (!opened) return;
    setRows(lines && lines.length > 0 ? lines.map((l) => ({ ...l })) : [{ label: '', odds: '' }]);
  }, [opened, lines]);

  function patchRow(index: number, partial: Partial<OddsHintLine>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...partial } : row)));
  }

  function addRow() {
    setRows((prev) => (prev.length >= ODDS_HINT_LINES_MAX ? prev : [...prev, { label: '', odds: '' }]));
  }

  function removeRow(index: number) {
    setRows((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length === 0 ? [{ label: '', odds: '' }] : next;
    });
  }

  function handleApply() {
    const cleaned = rows
      .map((r) => ({ label: r.label.trim(), odds: r.odds.trim() }))
      .filter((r) => r.label.length > 0 || r.odds.length > 0);
    for (const row of cleaned) {
      if (!row.label || !row.odds) {
        notifications.show({
          title: 'Ошибка',
          message: 'У каждой строки нужны и категория, и шанс',
          color: 'red',
        });
        return;
      }
      if (row.label.length > ODDS_HINT_FIELD_MAX_LENGTH || row.odds.length > ODDS_HINT_FIELD_MAX_LENGTH) {
        notifications.show({
          title: 'Ошибка',
          message: `Поля не длиннее ${ODDS_HINT_FIELD_MAX_LENGTH} символов`,
          color: 'red',
        });
        return;
      }
    }
    onApply(cleaned.length === 0 ? null : cleaned);
  }

  return (
    <Modal opened={opened} onClose={onClose} title="Пояснение шансов" size="lg">
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Строки для тултипа у «Шанс 1 билет» (до {ODDS_HINT_LINES_MAX}). Пустой список — иконки (i) не будет.
        </Text>
        {rows.map((row, index) => (
          <Group key={index} align="flex-end" wrap="nowrap" gap="xs">
            <TextInput
              label={index === 0 ? 'Категория' : undefined}
              placeholder="11 из 12"
              value={row.label}
              maxLength={ODDS_HINT_FIELD_MAX_LENGTH}
              style={{ flex: 1 }}
              onChange={(e) => patchRow(index, { label: e.currentTarget.value })}
            />
            <TextInput
              label={index === 0 ? 'Шанс' : undefined}
              placeholder="1:1.2M"
              value={row.odds}
              maxLength={ODDS_HINT_FIELD_MAX_LENGTH}
              style={{ flex: 1 }}
              onChange={(e) => patchRow(index, { odds: e.currentTarget.value })}
            />
            <ActionIcon variant="subtle" color="red" aria-label="Удалить строку" onClick={() => removeRow(index)} mb={4}>
              <IconX />
            </ActionIcon>
          </Group>
        ))}
        <Group justify="space-between">
          <Button variant="default" size="xs" disabled={rows.length >= ODDS_HINT_LINES_MAX} onClick={addRow}>
            Добавить строку
          </Button>
          <Group gap="xs">
            <Button variant="default" onClick={onClose}>
              Отмена
            </Button>
            <Button color="teal" onClick={handleApply}>
              Применить
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}
