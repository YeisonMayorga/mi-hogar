import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { TextInput, type TextInputProps } from 'react-native';

import { Campo, estilosEntrada } from '@/components/campo';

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
        <Campo etiqueta={etiqueta} error={fieldState.error?.message}>
          <TextInput
            {...inputProps}
            ref={field.ref}
            accessibilityLabel={etiqueta}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            style={[estilosEntrada.entrada, fieldState.error && estilosEntrada.conError]}
          />
        </Campo>
      )}
    />
  );
}
