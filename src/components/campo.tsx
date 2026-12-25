import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colores } from '@/lib/colores';

type Props = {
  etiqueta: string;
  error?: string;
  children: ReactNode;
};

export function Campo({ etiqueta, error, children }: Props) {
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {children}
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

export const estilosEntrada = StyleSheet.create({
  entrada: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: 8,
    fontSize: 16,
    color: colores.texto,
    backgroundColor: colores.superficie,
  },
  conError: {
    borderColor: colores.negativo,
  },
});

const styles = StyleSheet.create({
  campo: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: colores.texto,
  },
  error: {
    fontSize: 14,
    color: colores.negativo,
  },
});
