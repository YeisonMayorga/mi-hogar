import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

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
  const { activa } = useSesion();

  return (
    <Stack>
      <Stack.Protected guard={activa}>
        <Stack.Screen name="index" options={{ title: 'Mi Hogar' }} />
      </Stack.Protected>
      <Stack.Protected guard={!activa}>
        <Stack.Screen name="iniciar-sesion" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
