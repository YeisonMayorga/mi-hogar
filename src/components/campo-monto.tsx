import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { TextInput } from 'react-native';

import { Campo, estilosEntrada } from '@/components/campo';
import { conMiles } from '@/lib/dinero';

type Props<T extends FieldValues> = {
  control: Control<T>;
  nombre: Path<T>;
  etiqueta: string;
};

// Muestra puntos de miles, pero el formulario guarda solo los dígitos
export function CampoMonto<T extends FieldValues>({ control, nombre, etiqueta }: Props<T>) {
  return (
    <Controller
      control={control}
      name={nombre}
      render={({ field, fieldState }) => (
        <Campo etiqueta={etiqueta} error={fieldState.error?.message}>
          <TextInput
            ref={field.ref}
            accessibilityLabel={etiqueta}
            keyboardType="number-pad"
            placeholder="$ 0"
            value={field.value ? `$ ${conMiles(field.value)}` : ''}
            onChangeText={(texto) =>
              field.onChange(texto.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12))
            }
            onBlur={field.onBlur}
            style={[estilosEntrada.entrada, fieldState.error && estilosEntrada.conError]}
          />
        </Campo>
      )}
    />
  );
}
