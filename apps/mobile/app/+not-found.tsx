import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Не найдено' }} />
      <View style={styles.wrap}>
        <Text variant="headlineMedium">404</Text>
        <Text variant="bodyMedium">Такой страницы нет.</Text>
        <Link href="/" asChild>
          <Button mode="contained">На главную</Button>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
});
