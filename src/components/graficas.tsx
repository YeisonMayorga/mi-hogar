import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { formatoPesos } from '@/lib/dinero';
import { colores, coloresGrafica, fuentes } from '@/lib/tema';
import { vibrar } from '@/lib/vibrar';

// Va de 0 a la proporción indicada (entre 0 y 1) y sigue sus cambios
function useCrecimiento(proporcion: number) {
  const avance = useSharedValue(0);
  useEffect(() => {
    avance.set(withTiming(Math.min(Math.max(proporcion, 0), 1), { duration: 700 }));
  }, [avance, proporcion]);
  return avance;
}

export function BarraAvance({ proporcion }: { proporcion: number }) {
  const avance = useCrecimiento(proporcion);
  const animado = useAnimatedStyle(() => ({ width: `${avance.get() * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.min(proporcion, 1) * 100) }}
      style={styles.carril}
    >
      <Animated.View style={[styles.relleno, animado]} />
    </View>
  );
}

// Barras horizontales de una sola serie, de mayor a menor
export function BarrasHorizontales({ datos }: { datos: { nombre: string; valor: number }[] }) {
  const mayor = Math.max(...datos.map(({ valor }) => valor), 1);
  return (
    <View style={styles.barras}>
      {datos.map(({ nombre, valor }) => (
        <View key={nombre} style={styles.barra}>
          <View style={styles.rotulo}>
            <Text style={styles.nombre}>{nombre}</Text>
            <Text style={styles.valor}>{formatoPesos(valor)}</Text>
          </View>
          <BarraHorizontal proporcion={valor / mayor} />
        </View>
      ))}
    </View>
  );
}

function BarraHorizontal({ proporcion }: { proporcion: number }) {
  const avance = useCrecimiento(proporcion);
  const animado = useAnimatedStyle(() => ({ width: `${avance.get() * 100}%` }));
  return <Animated.View style={[styles.horizontal, animado]} />;
}

type Parte = { nombre: string; valor: number };

// Un total dividido en máximo 3 partes; el color de cada parte es fijo
export function BarraPartes({ partes }: { partes: readonly Parte[] }) {
  const total = partes.reduce((suma, { valor }) => suma + valor, 0);
  if (total <= 0) return null;
  return (
    <View style={styles.partes}>
      <View style={styles.apilada}>
        {partes.map(({ nombre, valor }, i) =>
          valor > 0 ? (
            <View
              key={nombre}
              style={{ flex: valor / total, backgroundColor: coloresGrafica[i] }}
            />
          ) : null,
        )}
      </View>
      {partes.map(({ nombre, valor }, i) => (
        <View key={nombre} style={styles.leyenda}>
          <View style={[styles.punto, { backgroundColor: coloresGrafica[i] }]} />
          <Text style={styles.nombre}>{nombre}</Text>
          <Text style={styles.valor}>{formatoPesos(valor)}</Text>
        </View>
      ))}
    </View>
  );
}

const ALTO = 130;

type Columna = { id: string; valor: number; etiqueta: string; detalle: string };

// Al tocar una columna se ve su detalle; empieza en la más reciente
export function Columnas({ datos }: { datos: Columna[] }) {
  const [elegida, setElegida] = useState('');
  const actual = datos.find(({ id }) => id === elegida) ?? datos[datos.length - 1];
  const mayor = Math.max(...datos.map(({ valor }) => valor), 0.01);

  return (
    <View style={styles.partes}>
      <View accessibilityLiveRegion="polite">
        <Text style={styles.destacado}>{actual.etiqueta}</Text>
        <Text style={styles.nombre}>{actual.detalle}</Text>
      </View>
      <View style={styles.columnas}>
        {datos.map(({ id, valor, etiqueta, detalle }) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={`${detalle}: ${etiqueta}`}
            accessibilityState={{ selected: id === actual.id }}
            onPress={() => {
              vibrar();
              setElegida(id);
            }}
            style={styles.ranura}
          >
            <ColumnaAnimada proporcion={valor / mayor} activa={id === actual.id} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function ColumnaAnimada({ proporcion, activa }: { proporcion: number; activa: boolean }) {
  const avance = useCrecimiento(proporcion);
  const animado = useAnimatedStyle(() => ({ height: Math.max(avance.get() * ALTO, 2) }));
  return <Animated.View style={[styles.columna, activa && styles.columnaActiva, animado]} />;
}

const styles = StyleSheet.create({
  carril: {
    height: 8,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: colores.primarioCarril,
  },
  relleno: {
    height: 8,
    borderRadius: 4,
    backgroundColor: coloresGrafica[0],
  },
  barras: {
    gap: 14,
  },
  barra: {
    gap: 6,
  },
  rotulo: {
    flexDirection: 'row',
    gap: 12,
  },
  nombre: {
    flex: 1,
    fontFamily: fuentes.media,
    fontSize: 14,
    color: colores.textoSuave,
  },
  valor: {
    fontFamily: fuentes.negrita,
    fontSize: 14,
    color: colores.texto,
  },
  horizontal: {
    height: 10,
    minWidth: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: coloresGrafica[0],
  },
  partes: {
    gap: 12,
  },
  apilada: {
    height: 12,
    flexDirection: 'row',
    gap: 2,
    overflow: 'hidden',
    borderRadius: 6,
  },
  leyenda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  punto: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  destacado: {
    fontFamily: fuentes.titular,
    fontSize: 22,
    color: colores.texto,
  },
  columnas: {
    height: ALTO,
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
  },
  ranura: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 1,
  },
  columna: {
    width: '100%',
    maxWidth: 22,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: colores.primarioMedio,
  },
  columnaActiva: {
    backgroundColor: coloresGrafica[0],
  },
});
