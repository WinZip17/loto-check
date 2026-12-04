import type { CSSProperties } from 'react';
import { Text, Tooltip } from '@mantine/core';
import { formatRub } from '@/utils/format';

const PLAYING_TOOLTIP = 'В данный момент проходит розыгрыш, информация о размере суперприза будет доступна позже';

type Props = {
  status: string | null | undefined;
  superPrize: number | null | undefined;
  size?: string;
  fw?: number;
  style?: CSSProperties;
};

function playingTooltipLabel(superPrize: number | null | undefined): string {
  if (superPrize != null && !Number.isNaN(superPrize)) {
    return `${PLAYING_TOOLTIP} Последний суперприз до уточнения: ${formatRub(superPrize)}.`;
  }
  return PLAYING_TOOLTIP;
}

export function SuperPrizeValue({ status, superPrize, size, fw, style }: Props) {
  const textProps = {
    span: true as const,
    ...(size !== undefined ? { size } : {}),
    ...(fw !== undefined ? { fw } : {}),
  };

  if (status === 'PLAYING') {
    return (
      <Tooltip label={playingTooltipLabel(superPrize)} multiline maw={320} withArrow>
        <Text {...textProps} style={{ ...style, cursor: 'help', borderBottom: '1px dotted currentColor' }}>
          Уточняется
        </Text>
      </Tooltip>
    );
  }

  return (
    <Text {...textProps} style={style}>
      {formatRub(superPrize)}
    </Text>
  );
}
