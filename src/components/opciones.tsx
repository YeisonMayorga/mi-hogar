import { useState } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Campo } from '@/components/campo';
import { Icono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { colores, fuentes, radios } from '@/lib/tema';
import { vibrar } from '@/lib/vibrar';

export type Opcion<V extends string = string> = { valor: V; texto: string; icono?: NombreIcono };

type OpcionesProps<V extends string> = {
  opciones: readonly Opcion<V>[];
  valor: string;
  onCambio: (valor: V) => void;
};

export function Opciones<V extends string>({ opciones, valor, onCambio }: OpcionesProps<V>) {
  return (
    <View accessibilityRole="radiogroup" style={styles.grupo}>
      {opciones.map((opcion) => {
        const elegida = opcion.valor === valor;
        return (
          <Presionable
            key={opcion.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegida }}
            onPress={() => onCambio(opcion.valor)}
            style={[styles.opcion, elegida && styles.elegida]}
          >
            {opcion.icono && (
              <Icono
                nombre={opcion.icono}
                tamano={18}
                color={elegida ? colores.claro : colores.primario}
              />
            )}
            <Text style={[styles.texto, elegida && styles.textoElegido]}>{opcion.texto}</Text>
          </Presionable>
        );
      })}
    </View>
  );
}

const MARGEN = 4;

// Para pocas opciones cortas: un indicador se desliza hasta la elegida
export function Segmentos<V extends string>({ opciones, valor, onCambio }: OpcionesProps<V>) {
  const [ancho, setAncho] = useState(0);
  const anchoSegmento = Math.max(ancho - MARGEN * 2, 0) / opciones.length;
  const indice = Math.max(
    opciones.findIndex((opcion) => opcion.valor === valor),
    0,
  );
  const posicion = useAnimatedStyle(
    () => ({
      transform: [{ translateX: withTiming(indice * anchoSegmento, { duration: 220 }) }],
    }),
    [indice, anchoSegmento],
  );

  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={({ nativeEvent }) => setAncho(nativeEvent.layout.width)}
      style={styles.segmentos}
    >
      {ancho > 0 && (
        <Animated.View style={[styles.indicador, { width: anchoSegmento }, posicion]} />
      )}
      {opciones.map((opcion) => {
        const elegida = opcion.valor === valor;
        return (
          <Pressable
            key={opcion.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegida }}
            onPress={() => {
              vibrar();
              onCambio(opcion.valor);
            }}
            style={styles.segmento}
          >
            <Text style={[styles.textoSegmento, elegida && styles.textoElegido]}>
              {opcion.texto}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type CampoProps<T extends FieldValues> = {
  control: Control<T>;
  nombre: Path<T>;
  etiqueta: string;
  opciones: readonly Opcion[];
  segmentado?: boolean;
};

export function CampoOpciones<T extends FieldValues>({
  control,
  nombre,
  etiqueta,
  opciones,
  segmentado = false,
}: CampoProps<T>) {
  const Selector = segmentado ? Segmentos : Opciones;
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => (
        <Campo etiqueta={etiqueta} error={fieldState.error?.message}>
          <Selector opciones={opciones} valor={field.value} onCambio={field.onChange} />
        </Campo>
      )}
    />
  );
}

const styles = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  opcion: {
    minHeight: 48,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: colores.borde,
    borderRadius: 24,
    backgroundColor: colores.superficie,
  },
  elegida: {
    borderColor: colores.primario,
    backgroundColor: colores.primario,
  },
  texto: {
    flexShrink: 1,
    fontFamily: fuentes.seminegrita,
    fontSize: 14,
    color: colores.texto,
  },
  textoElegido: {
    color: colores.claro,
  },
  segmentos: {
    flexDirection: 'row',
    padding: MARGEN,
    borderRadius: radios.campo + MARGEN,
    backgroundColor: colores.neutro,
  },
  indicador: {
    position: 'absolute',
    top: MARGEN,
    bottom: MARGEN,
    left: MARGEN,
    borderRadius: radios.campo,
    backgroundColor: colores.primario,
  },
  segmento: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  textoSegmento: {
    fontFamily: fuentes.negrita,
    fontSize: 14,
    textAlign: 'center',
    color: colores.texto,
  },
});
