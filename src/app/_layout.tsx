import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { SesionProvider, useSesion } from '@/lib/sesion';

export default function RootLayout() {
  return (
    <SesionProvider>
      <Navegador />
      <StatusBar style="dark" />
    </SesionProvider>
  );
}

function Navegador() {
  const { sesion, cargando } = useSesion();

  if (cargando) {
    return (
      <View style={styles.carga}>
        <ActivityIndicator accessibilityLabel="Cargando" size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Protected guard={!!sesion}>
        <Stack.Screen name="index" options={{ title: 'Mi Hogar' }} />
      </Stack.Protected>
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="iniciar-sesion" options={{ headerShown: false }} />
        <Stack.Screen name="registro" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  carga: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
});
