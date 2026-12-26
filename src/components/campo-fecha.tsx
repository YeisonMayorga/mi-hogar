import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { StyleSheet, Text } from 'react-native';

import { Campo, estilosEntrada } from '@/components/campo';
import { Icono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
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
            <Presionable
              escala={0.98}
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
                estilosEntrada.caja,
                styles.boton,
                fieldState.error && estilosEntrada.conError,
              ]}
            >
              <Icono nombre="event" />
              <Text style={estilosEntrada.texto}>{texto}</Text>
            </Presionable>
          </Campo>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  boton: {
    gap: 10,
    paddingHorizontal: 16,
  },
});
