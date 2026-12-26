import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colores, fuentes, type Tono } from '@/lib/tema';

export type NombreIcono = ComponentProps<typeof MaterialIcons>['name'];

const FONDOS = {
  normal: { backgroundColor: colores.primarioSuave },
  positivo: { backgroundColor: colores.positivoSuave },
  negativo: { backgroundColor: colores.negativoSuave },
};

const TINTAS = {
  normal: colores.primario,
  positivo: colores.positivo,
  negativo: colores.negativo,
};

export function Icono({
  nombre,
  color = colores.primario,
  tamano = 22,
}: {
  nombre: NombreIcono;
  color?: string;
  tamano?: number;
}) {
  return <MaterialIcons name={nombre} color={color} size={tamano} />;
}

export function InsigniaIcono({ nombre, tono = 'normal' }: { nombre: NombreIcono; tono?: Tono }) {
  return (
    <View style={[styles.insignia, FONDOS[tono]]}>
      <Icono nombre={nombre} color={TINTAS[tono]} />
    </View>
  );
}

// Es decorativo: el nombre completo siempre va escrito al lado
export function InsigniaPersona({ nombre }: { nombre: string }) {
  const iniciales = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => [...palabra][0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.insignia, styles.persona]}
    >
      <Text allowFontScaling={false} style={styles.iniciales}>
        {iniciales}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  insignia: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  persona: {
    borderRadius: 21,
    backgroundColor: colores.tinta,
  },
  iniciales: {
    fontFamily: fuentes.negrita,
    fontSize: 14,
    color: colores.dorado,
  },
});
