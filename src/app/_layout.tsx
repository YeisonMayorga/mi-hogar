import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { AvisoDeActualizacion } from '@/components/actualizacion';
import { Dialogo } from '@/components/dialogo';
import { PantallaCarga } from '@/components/pantalla-carga';
import { SinConexion } from '@/components/sin-conexion';
import { useDatosDeLaCuenta } from '@/lib/avisos';
import { BloqueoProvider, useBloqueo } from '@/lib/bloqueo';
import { queryClient, useHogar } from '@/lib/consultas';
import { SesionProvider, useSesion } from '@/lib/sesion';
import { colores, fuentes } from '@/lib/tema';

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    // Al volver a la app se actualizan los datos que otros miembros pudieron cambiar
    const suscripcion = AppState.addEventListener('change', (estado) => {
      focusManager.setFocused(estado === 'active');
    });
    return () => suscripcion.remove();
  }, []);

  // Si las fuentes fallan, la app sigue con las del celular
  if (!fuentesListas && !errorFuentes) return <PantallaCarga />;

  return (
    <QueryClientProvider client={queryClient}>
      <SesionProvider>
        <BloqueoProvider>
          <Navegador />
          <Dialogo />
          <AvisoDeActualizacion />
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
    return <PantallaCarga />;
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
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colores.fondo },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colores.fondo },
        headerTintColor: colores.tinta,
        headerTitleStyle: { fontFamily: fuentes.negrita, fontSize: 18 },
      }}
    >
      <Stack.Protected guard={conHogar} redirectTo={destino}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="miembros" options={{ title: 'Miembros e invitación' }} />
        <Stack.Screen name="gastos" options={{ title: 'Movimientos del hogar' }} />
        <Stack.Screen name="compras" options={{ title: 'Compras pendientes' }} />
        <Stack.Screen name="fijos" options={{ title: 'Ingresos y gastos fijos' }} />
        <Stack.Screen name="fijo" options={{ title: 'Ingreso o gasto fijo' }} />
        <Stack.Screen name="pagar-fijo" options={{ title: 'Registrar el fijo del mes' }} />
        <Stack.Screen name="energia" options={{ headerShown: false }} />
        <Stack.Screen name="nombre-hogar" options={{ title: 'Nombre del hogar' }} />
        <Stack.Screen name="reparto" options={{ title: 'Reparto de gastos' }} />
        <Stack.Screen name="nuevo-movimiento" options={{ title: 'Nuevo movimiento' }} />
        <Stack.Screen name="metas" options={{ title: 'Metas de ahorro' }} />
        <Stack.Screen name="nueva-meta" options={{ title: 'Nueva meta' }} />
        <Stack.Screen name="meta/[id]" options={{ title: 'Meta de ahorro' }} />
        <Stack.Screen name="balance" options={{ title: 'Balance general' }} />
        <Stack.Screen name="disponible" options={{ title: 'Mi disponible' }} />
        <Stack.Screen name="activo" options={{ title: 'Activo' }} />
        <Stack.Screen name="simulador" options={{ title: 'Simulador de créditos' }} />
        <Stack.Screen name="nuevo-gasto" options={{ title: 'Nuevo gasto del hogar' }} />
        <Stack.Screen name="nueva-deuda" options={{ title: 'Nueva deuda o préstamo' }} />
        <Stack.Screen name="deuda/[id]" options={{ title: 'Detalle de la deuda' }} />
        <Stack.Screen name="abonar/[id]" options={{ title: 'Registrar abono' }} />
        <Stack.Screen name="recordatorios" options={{ title: 'Recordatorios' }} />
        <Stack.Screen name="nuevo-recordatorio" options={{ title: 'Nuevo recordatorio' }} />
        <Stack.Screen name="contador" options={{ title: 'Contador de energía' }} />
        <Stack.Screen name="nuevo-corte" options={{ title: 'Corte del mes' }} />
        <Stack.Screen name="nueva-lectura" options={{ title: 'Nueva lectura' }} />
      </Stack.Protected>
      <Stack.Protected guard={abierta && !hogar.data} redirectTo={destino}>
        <Stack.Screen name="elegir-hogar" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={abierta} redirectTo={destino}>
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes' }} />
        <Stack.Screen name="perfil" options={{ title: 'Mi perfil' }} />
        <Stack.Screen name="sonidos" options={{ title: 'Sonido de los avisos' }} />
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
