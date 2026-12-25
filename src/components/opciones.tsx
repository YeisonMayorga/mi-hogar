import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Campo } from '@/components/campo';
import { colores } from '@/lib/colores';

export type Opcion<V extends string = string> = { valor: V; texto: string };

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
          <Pressable
            key={opcion.valor}
            accessibilityRole="radio"
            accessibilityState={{ checked: elegida }}
            onPress={() => onCambio(opcion.valor)}
            style={[styles.opcion, elegida && styles.elegida]}
          >
            <Text style={[styles.texto, elegida && styles.textoElegido]}>{opcion.texto}</Text>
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
};

export function CampoOpciones<T extends FieldValues>({
  control,
  nombre,
  etiqueta,
  opciones,
}: CampoProps<T>) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => (
        <Campo etiqueta={etiqueta} error={fieldState.error?.message}>
          <Opciones opciones={opciones} valor={field.value} onCambio={field.onChange} />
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
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    borderRadius: 24,
    backgroundColor: colores.superficie,
  },
  elegida: {
    borderColor: colores.primario,
    backgroundColor: colores.primario,
  },
  texto: {
    fontSize: 15,
    color: colores.texto,
  },
  textoElegido: {
    fontWeight: '600',
    color: '#fff',
  },
});
