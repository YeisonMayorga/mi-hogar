import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colores } from '@/lib/colores';

type Props = {
  titulo: string;
  detalle?: string;
  valor?: string;
  tono?: 'normal' | 'positivo' | 'negativo';
  onPress?: () => void;
  onBorrar?: () => void;
};

export function Fila({ titulo, detalle, valor, tono = 'normal', onPress, onBorrar }: Props) {
  return (
    <View style={styles.fila}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={styles.contenido}
      >
        <View style={styles.textos}>
          <Text style={styles.titulo}>{titulo}</Text>
          {detalle && <Text style={styles.detalle}>{detalle}</Text>}
        </View>
        {valor && <Text style={[styles.valor, styles[tono]]}>{valor}</Text>}
      </Pressable>
      {onBorrar && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Borrar ${titulo}`}
          onPress={onBorrar}
          style={styles.borrar}
        >
          <Text style={styles.textoBorrar}>Borrar</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colores.borde,
  },
  contenido: {
    flex: 1,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
  titulo: {
    fontSize: 16,
    color: colores.texto,
  },
  detalle: {
    fontSize: 14,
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
  borrar: {
    minHeight: 48,
    justifyContent: 'center',
    paddingLeft: 12,
  },
  textoBorrar: {
    fontSize: 14,
    color: colores.negativo,
  },
});
