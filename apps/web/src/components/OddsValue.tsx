import { ActionIcon, Group, HoverCard, Stack, Text, Tooltip } from '@mantine/core';
import type { OddsHintLine } from '@loto/shared';

const ODDS_DYNAMIC_TOOLTIP =
  'Вероятность этой лотереи динамическая зависит от факторов, которые известны только во время розыгрыша, предварительное вычисление невозможно';

function IconInfo({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

type OddsValueProps = {
  value: string;
  dynamic?: boolean;
  size?: 'sm' | 'md';
  /** Пояснение по категориям; только для «Шанс 1 билет», не при dynamic */
  hintLines?: OddsHintLine[] | null;
};

export function OddsValue({ value, dynamic = false, size, hintLines }: OddsValueProps) {
  const hints = !dynamic && hintLines && hintLines.length > 0 ? hintLines : null;

  const text = (
    <Text
      {...(size !== undefined ? { size } : {})}
      ff="monospace"
      span={dynamic || Boolean(hints)}
      style={dynamic ? { cursor: 'help', borderBottom: '1px dotted currentColor' } : undefined}
    >
      {value}
    </Text>
  );

  const valueNode = dynamic ? (
    <Tooltip label={ODDS_DYNAMIC_TOOLTIP} multiline maw={280} withArrow>
      {text}
    </Tooltip>
  ) : (
    text
  );

  if (!hints) {
    return valueNode;
  }

  const list = (
    <Stack gap={4}>
      {hints.map((line) => (
        <Group key={`${line.label}-${line.odds}`} justify="space-between" gap="md" wrap="nowrap">
          <Text size="sm">{line.label}</Text>
          <Text size="sm" ff="monospace" fw={600}>
            {line.odds}
          </Text>
        </Group>
      ))}
    </Stack>
  );

  return (
    <Group gap={4} wrap="nowrap" justify="flex-start" display="inline-flex" style={{ verticalAlign: 'middle' }}>
      {valueNode}
      <HoverCard width={260} position="bottom-start" withArrow shadow="md" openDelay={150} closeDelay={100}>
        <HoverCard.Target>
          <ActionIcon variant="subtle" color="gray" size="xs" radius="xl" aria-label="Пояснение шансов">
            <IconInfo />
          </ActionIcon>
        </HoverCard.Target>
        <HoverCard.Dropdown>{list}</HoverCard.Dropdown>
      </HoverCard>
    </Group>
  );
}
