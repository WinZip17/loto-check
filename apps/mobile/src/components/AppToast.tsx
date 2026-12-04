import { Snackbar, Text } from 'react-native-paper';
import { useToastStore } from '@/stores/toastStore';

export function AppToast() {
  const visible = useToastStore((s) => s.visible);
  const title = useToastStore((s) => s.title);
  const message = useToastStore((s) => s.message);
  const kind = useToastStore((s) => s.kind);
  const hide = useToastStore((s) => s.hide);

  const bg = kind === 'green' ? '#1f7f53' : kind === 'yellow' ? '#8a6208' : kind === 'error' ? '#a51f18' : undefined;

  return (
    <Snackbar
      visible={visible}
      onDismiss={hide}
      duration={8000}
      style={bg ? { backgroundColor: bg } : undefined}
      action={{ label: 'OK', onPress: hide }}
    >
      <Text style={{ color: '#fff', fontWeight: '700' }}>{title}</Text>
      {'\n'}
      <Text style={{ color: '#fff' }}>{message}</Text>
    </Snackbar>
  );
}
