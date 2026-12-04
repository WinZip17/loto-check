import { Badge } from '@mantine/core';
import type { TrafficLight } from '@loto/shared';
import { trafficLightLabel } from '@/utils/format';

const COLORS: Record<TrafficLight, string> = {
  red: 'signalRed',
  yellow: 'signalYellow',
  green: 'signalGreen',
};

type Props = {
  light: TrafficLight | null;
};

export function TrafficLightBadge({ light }: Props) {
  if (!light) {
    return (
      <Badge variant="light" color="gray">
        Нет данных
      </Badge>
    );
  }

  return (
    <Badge variant="filled" color={COLORS[light]} size="lg">
      {trafficLightLabel(light)}
    </Badge>
  );
}
