import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { InsigniaIcono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { ANCHO_MAXIMO, colores, fuentes, radios, sombras } from '@/lib/tema';

type Accion = { titulo: string; icono: NombreIcono; onPress: () => void };

// Cuadrícula que ajusta sus columnas al ancho y al tamaño de letra del celular
export function Acciones({ acciones }: { acciones: readonly Accion[] }) {
  const { width, fontScale } = useWindowDimensions();
  const util = width / fontScale;
  const columnas = util >= ANCHO_MAXIMO ? 8 : util >= 340 ? 4 : 2;

  return (
    <Animated.View entering={FadeInDown.duration(380)} style={styles.tarjeta}>
      {acciones.map(({ titulo, icono, onPress }) => (
        <Presionable
          key={titulo}
          accessibilityRole="button"
          escala={0.92}
          onPress={onPress}
          style={[styles.accion, { width: `${100 / columnas}%` }]}
        >
          <InsigniaIcono nombre={icono} />
          <Text style={styles.texto}>{titulo}</Text>
        </Presionable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    paddingHorizontal: 8,
    paddingVertical: 14,
    borderRadius: radios.tarjeta,
    backgroundColor: colores.superficie,
    boxShadow: sombras.tarjeta,
  },
  accion: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
    paddingVertical: 6,
  },
  texto: {
    fontFamily: fuentes.seminegrita,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    color: colores.texto,
  },
});
