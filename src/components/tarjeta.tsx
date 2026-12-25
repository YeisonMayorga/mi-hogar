import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colores } from '@/lib/colores';

export function Tarjeta({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <View style={styles.tarjeta}>
      {titulo && (
        <Text accessibilityRole="header" style={styles.titulo}>
          {titulo}
        </Text>
      )}
      {children}
    </View>
  );
}

type Tono = 'normal' | 'positivo' | 'negativo';

export function Dato({
  etiqueta,
  valor,
  tono = 'normal',
}: {
  etiqueta: string;
  valor: string;
  tono?: Tono;
}) {
  return (
    <View style={styles.dato}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={[styles.valor, styles[tono]]}>{valor}</Text>
    </View>
  );
}

export function Nota({ children }: { children: ReactNode }) {
  return <Text style={styles.nota}>{children}</Text>;
}

const styles = StyleSheet.create({
  tarjeta: {
    gap: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: colores.superficie,
  },
  titulo: {
    fontSize: 18,
    fontWeight: '600',
    color: colores.texto,
  },
  dato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  etiqueta: {
    flex: 1,
    fontSize: 16,
    color: colores.textoSuave,
  },
  valor: {
    fontSize: 16,
    fontWeight: '600',
  },
  normal: {
    color: colores.texto,
  },
  positivo: {
    color: colores.positivo,
  },
  negativo: {
    color: colores.negativo,
  },
  nota: {
    fontSize: 14,
    color: colores.textoSuave,
  },
});
