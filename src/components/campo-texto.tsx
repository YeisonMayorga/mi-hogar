import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

type Props<T extends FieldValues> = Omit<TextInputProps, 'value' | 'onChangeText' | 'onBlur'> & {
  control: Control<T>;
  nombre: Path<T>;
  etiqueta: string;
};

export function CampoTexto<T extends FieldValues>({
  control,
  nombre,
  etiqueta,
  ...inputProps
}: Props<T>) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => (
        <View style={styles.campo}>
          <Text style={styles.etiqueta}>{etiqueta}</Text>
          <TextInput
            {...inputProps}
            ref={field.ref}
            accessibilityLabel={etiqueta}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            style={[styles.entrada, fieldState.error && styles.entradaError]}
          />
          {fieldState.error && (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {fieldState.error.message}
            </Text>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  campo: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  entrada: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#6B7280',
    borderRadius: 8,
    fontSize: 16,
    color: '#111827',
  },
  entradaError: {
    borderColor: '#B91C1C',
  },
  error: {
    fontSize: 14,
    color: '#B91C1C',
  },
});
