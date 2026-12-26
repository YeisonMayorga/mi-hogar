import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ColorValue } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { NombreIcono } from '@/components/icono';
import { colores, fuentes, sombras } from '@/lib/tema';
import { vibrar } from '@/lib/vibrar';

function icono(nombre: NombreIcono) {
  return function IconoDePestana({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <View style={[styles.icono, focused && styles.iconoActivo]}>
        <MaterialIcons name={nombre} color={color as string} size={24} />
      </View>
    );
  };
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const alFrente = useIsFocused();

  return (
    <>
      {alFrente && <StatusBar style="light" />}
      <Tabs
        screenListeners={{ tabPress: vibrar }}
        screenOptions={{
          headerShown: false,
          animation: 'shift',
          sceneStyle: { backgroundColor: colores.fondo },
          tabBarActiveTintColor: colores.primario,
          tabBarInactiveTintColor: colores.textoSuave,
          tabBarAllowFontScaling: false,
          tabBarHideOnKeyboard: true,
          tabBarLabelPosition: 'below-icon',
          tabBarIconStyle: styles.cajaIcono,
          tabBarLabelStyle: styles.texto,
          tabBarStyle: [
            styles.barra,
            { height: 74 + insets.bottom, paddingBottom: insets.bottom + 8 },
          ],
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('home') }} />
        <Tabs.Screen
          name="finanzas"
          options={{ title: 'Finanzas', tabBarIcon: icono('account-balance-wallet') }}
        />
        <Tabs.Screen
          name="gastos"
          options={{ title: 'Gastos', tabBarIcon: icono('receipt-long') }}
        />
        <Tabs.Screen name="deudas" options={{ title: 'Deudas', tabBarIcon: icono('handshake') }} />
        <Tabs.Screen name="energia" options={{ title: 'Energía', tabBarIcon: icono('bolt') }} />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  barra: {
    paddingTop: 6,
    borderTopWidth: 0,
    backgroundColor: colores.superficie,
    boxShadow: sombras.barra,
  },
  cajaIcono: {
    width: 56,
    height: 32,
  },
  icono: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  iconoActivo: {
    backgroundColor: colores.primarioSuave,
  },
  texto: {
    marginTop: 2,
    fontFamily: fuentes.negrita,
    fontSize: 11,
    lineHeight: 16,
  },
});
