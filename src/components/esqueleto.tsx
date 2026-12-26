import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colores } from '@/lib/tema';

// Silueta de una lista mientras llegan los datos
export function Esqueleto() {
  const opacidad = useSharedValue(1);
  const animado = useAnimatedStyle(() => ({ opacity: opacidad.get() }));

  useEffect(() => {
    opacidad.set(withRepeat(withTiming(0.4, { duration: 700 }), -1, true));
    return () => cancelAnimation(opacidad);
  }, [opacidad]);

  return (
    <Animated.View accessible accessibilityLabel="Cargando" style={[styles.lista, animado]}>
      {[0, 1, 2].map((fila) => (
        <View key={fila} style={styles.fila}>
          <View style={styles.insignia} />
          <View style={styles.lineas}>
            <View style={styles.linea} />
            <View style={[styles.linea, styles.corta]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lista: {
    gap: 16,
    paddingVertical: 4,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  insignia: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colores.neutro,
  },
  lineas: {
    flex: 1,
    gap: 8,
  },
  linea: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colores.neutro,
  },
  corta: {
    width: '55%',
  },
});
