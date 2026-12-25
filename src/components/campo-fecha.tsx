import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Campo, estilosEntrada } from '@/components/campo';
import { aFechaIso, deFechaIso, formatoFecha } from '@/lib/fechas';

type Props<T extends FieldValues> = {
  control: Control<T>;
  nombre: Path<T>;
  etiqueta: string;
  minima?: Date;
  maxima?: Date;
};

export function CampoFecha<T extends FieldValues>({
  control,
  nombre,
  etiqueta,
  minima,
  maxima,
}: Props<T>) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => {
        const valor: string = field.value;
        const texto = valor ? formatoFecha(valor) : 'Sin fecha';
        return (
          <Campo etiqueta={etiqueta} error={fieldState.error?.message}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${etiqueta}: ${texto}`}
              onPress={() =>
                DateTimePickerAndroid.open({
                  mode: 'date',
                  value: valor ? deFechaIso(valor) : new Date(),
                  minimumDate: minima,
                  maximumDate: maxima,
                  onValueChange: (_evento, fecha) => field.onChange(aFechaIso(fecha)),
                })
              }
              style={[
                estilosEntrada.entrada,
                styles.boton,
                fieldState.error && estilosEntrada.conError,
              ]}
            >
              <Text style={styles.texto}>{texto}</Text>
            </Pressable>
          </Campo>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  boton: {
    justifyContent: 'center',
  },
  texto: {
    fontSize: 16,
  },
});
