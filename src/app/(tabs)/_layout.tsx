import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { colores } from '@/lib/colores';

function icono(nombre: ComponentProps<typeof MaterialIcons>['name']) {
  return function Icono({ color, size }: { color: ColorValue; size: number }) {
    return <MaterialIcons name={nombre} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colores.primario }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: icono('home') }} />
      <Tabs.Screen
        name="finanzas"
        options={{ title: 'Finanzas', tabBarIcon: icono('account-balance-wallet') }}
      />
      <Tabs.Screen name="gastos" options={{ title: 'Gastos', tabBarIcon: icono('receipt-long') }} />
      <Tabs.Screen name="deudas" options={{ title: 'Deudas', tabBarIcon: icono('handshake') }} />
      <Tabs.Screen name="energia" options={{ title: 'Energía', tabBarIcon: icono('bolt') }} />
    </Tabs>
  );
}
