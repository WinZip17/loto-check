import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

type PadId = 'red' | 'yellow' | 'green';

const PADS: { id: PadId; color: string; lit: string; label: string }[] = [
  { id: 'red', color: '#8a1f1a', lit: '#e0362b', label: 'Красный' },
  { id: 'yellow', color: '#8a6208', lit: '#f5b820', label: 'Жёлтый' },
  { id: 'green', color: '#1a6b48', lit: '#2a9f68', label: 'Зелёный' },
];

const STEP_MS = 550;
const GAP_MS = 180;
const LIT_MS = 380;

type Phase = 'ready' | 'watch' | 'input' | 'miss';

function lightVibrate(): void {
  try {
    if (Platform.OS === 'web') return;
    Vibration.vibrate(Platform.OS === 'android' ? 12 : 1);
  } catch {
    // ignore
  }
}

function randomPad(): PadId {
  return PADS[Math.floor(Math.random() * PADS.length)]!.id;
}

type Props = {
  onBack: () => void;
};

/** Пасхалка Simon — встраивается в экран offline, без отдельного роута. */
export function SimonGame({ onBack }: Props) {
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('ready');
  const [sequence, setSequence] = useState<PadId[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [lit, setLit] = useState<PadId | null>(null);
  const [round, setRound] = useState(0);
  const cancelledRef = useRef(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      clearTimers();
    };
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      if (!cancelledRef.current) fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const playSequence = useCallback(
    (seq: PadId[]) => {
      clearTimers();
      setPhase('watch');
      setLit(null);
      setInputIndex(0);

      let delay = 400;
      seq.forEach((pad, i) => {
        schedule(() => setLit(pad), delay);
        schedule(() => setLit(null), delay + LIT_MS);
        delay += STEP_MS + GAP_MS;
        if (i === seq.length - 1) {
          schedule(() => setPhase('input'), delay);
        }
      });
    },
    [clearTimers, schedule],
  );

  const startRound = useCallback(
    (prev: PadId[] = []) => {
      const next = [...prev, randomPad()];
      setSequence(next);
      setRound(next.length);
      playSequence(next);
    },
    [playSequence],
  );

  const onPad = (id: PadId) => {
    if (phase !== 'input') return;
    lightVibrate();
    setLit(id);
    schedule(() => setLit(null), 160);

    const expected = sequence[inputIndex];
    if (id !== expected) {
      clearTimers();
      setPhase('miss');
      setLit(null);
      return;
    }

    const nextIndex = inputIndex + 1;
    if (nextIndex >= sequence.length) {
      setPhase('watch');
      schedule(() => startRound(sequence), 500);
      return;
    }
    setInputIndex(nextIndex);
  };

  const onStart = () => {
    clearTimers();
    setSequence([]);
    setRound(0);
    setInputIndex(0);
    setLit(null);
    startRound([]);
  };

  const hint = phase === 'ready' ? 'Смотри → повтори' : phase === 'watch' ? 'Смотри…' : phase === 'input' ? 'Твоя очередь' : 'Мимо';

  return (
    <View style={styles.root}>
      <Text variant="headlineSmall" style={{ color: theme.colors.onBackground, textAlign: 'center' }}>
        Светофор
      </Text>
      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
        {hint}
        {round > 0 && phase !== 'ready' ? ` · раунд ${round}` : ''}
      </Text>

      <View style={styles.pads}>
        {PADS.map((pad) => {
          const active = lit === pad.id;
          return (
            <Pressable
              key={pad.id}
              accessibilityLabel={pad.label}
              disabled={phase !== 'input'}
              onPress={() => onPad(pad.id)}
              style={[
                styles.pad,
                {
                  backgroundColor: active ? pad.lit : pad.color,
                  opacity: phase === 'input' || active ? 1 : 0.85,
                  transform: [{ scale: active ? 1.04 : 1 }],
                },
              ]}
            />
          );
        })}
      </View>

      {phase === 'ready' || phase === 'miss' ? (
        <Button mode="contained" onPress={onStart} style={styles.button}>
          {phase === 'miss' ? 'Ещё раз' : 'Начать'}
        </Button>
      ) : null}

      <Button mode="text" onPress={onBack} style={styles.back}>
        К связи
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  pads: {
    alignSelf: 'center',
    gap: 14,
    marginVertical: 12,
  },
  pad: {
    width: 200,
    height: 72,
    borderRadius: 36,
  },
  button: {
    alignSelf: 'center',
    minWidth: 160,
  },
  back: {
    alignSelf: 'center',
  },
});
