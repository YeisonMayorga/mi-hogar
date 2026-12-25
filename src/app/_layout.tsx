import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';

import { SinConexion } from '@/components/sin-conexion';
import { useDatosDeLaCuenta } from '@/lib/avisos';
import { BloqueoProvider, useBloqueo } from '@/lib/bloqueo';
import { colores } from '@/lib/colores';
import { queryClient, useHogar } from '@/lib/consultas';
import { SesionProvider, useSesion } from '@/lib/sesion';

export default function RootLayout() {
  useEffect(() => {
    // Al volver a la app se actualizan los datos que otros miembros pudieron cambiar
    const suscripcion = AppState.addEventListener('change', (estado) => {
      focusManager.setFocused(estado === 'active');
    });
    return () => suscripcion.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SesionProvider>
        <BloqueoProvider>
          <Navegador />
        </BloqueoProvider>
        <StatusBar style="dark" />
      </SesionProvider>
    </QueryClientProvider>
  );
}

function Navegador() {
  const { sesion, cargando } = useSesion();
  const bloqueo = useBloqueo();
  const hogar = useHogar();
  useDatosDeLaCuenta();

  const abierta = !!sesion && !bloqueo.bloqueada;

  if (cargando || bloqueo.cargando || (abierta && hogar.isLoading)) {
    return (
      <View style={styles.carga}>
        <ActivityIndicator accessibilityLabel="Cargando" size="large" color={colores.primario} />
      </View>
    );
  }

  if (abierta && hogar.data === undefined) {
    return <SinConexion error={hogar.error} onReintentar={() => hogar.refetch()} />;
  }

  const conHogar = abierta && !!hogar.data;

  // Sin este destino explícito, Expo Router elige otra pantalla permitida, como la del PIN
  const destino = !sesion
    ? '/iniciar-sesion'
    : bloqueo.bloqueada
      ? '/desbloquear'
      : conHogar
        ? '/'
        : '/elegir-hogar';

  return (
    <Stack>
      <Stack.Protected guard={conHogar} redirectTo={destino}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="hogar" options={{ title: 'Mi hogar' }} />
        <Stack.Screen name="reparto" options={{ title: 'Reparto de gastos' }} />
        <Stack.Screen name="nuevo-movimiento" options={{ title: 'Nuevo movimiento' }} />
        <Stack.Screen name="metas" options={{ title: 'Metas de ahorro' }} />
        <Stack.Screen name="nueva-meta" options={{ title: 'Nueva meta' }} />
        <Stack.Screen name="meta/[id]" options={{ title: 'Meta de ahorro' }} />
        <Stack.Screen name="balance" options={{ title: 'Balance general' }} />
        <Stack.Screen name="activo" options={{ title: 'Activo' }} />
        <Stack.Screen name="simulador" options={{ title: 'Simulador de créditos' }} />
        <Stack.Screen name="nuevo-gasto" options={{ title: 'Nuevo gasto del hogar' }} />
        <Stack.Screen name="nueva-deuda" options={{ title: 'Nueva deuda o préstamo' }} />
        <Stack.Screen name="deuda/[id]" options={{ title: 'Detalle de la deuda' }} />
        <Stack.Screen name="abonar/[id]" options={{ title: 'Registrar abono' }} />
        <Stack.Screen name="recordatorios" options={{ title: 'Recordatorios' }} />
        <Stack.Screen name="nuevo-recordatorio" options={{ title: 'Nuevo recordatorio' }} />
        <Stack.Screen name="contador" options={{ title: 'Contador de energía' }} />
        <Stack.Screen name="nueva-lectura" options={{ title: 'Nueva lectura' }} />
      </Stack.Protected>
      <Stack.Protected guard={abierta && !hogar.data} redirectTo={destino}>
        <Stack.Screen name="elegir-hogar" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={abierta} redirectTo={destino}>
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="pin" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!!sesion && bloqueo.bloqueada} redirectTo={destino}>
        <Stack.Screen name="desbloquear" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!sesion} redirectTo={destino}>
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
