import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import type { TextInputProps } from 'react-native';

import { Campo, Entrada } from '@/components/campo';

type Props<T extends FieldValues> = Omit<
  TextInputProps,
  'value' | 'onChangeText' | 'onBlur' | 'style'
> & {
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
          <Entrada
            {...inputProps}
            ref={field.ref}
            accessibilityLabel={etiqueta}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            conError={!!fieldState.error}
          />
        </Campo>
      )}
    />
  );
}
