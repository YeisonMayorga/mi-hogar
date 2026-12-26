import type { Control, FieldValues, Path } from 'react-hook-form';

import { CampoOpciones } from '@/components/opciones';

const APORTES = [
  { valor: 'UNO', texto: 'Una persona' },
  { valor: 'TODOS', texto: 'Cada uno su parte' },
];

// Si cada uno ya puso su parte, el gasto queda pagado y no crea deudas
export function CampoAporte<T extends FieldValues>({
  control,
  nombre,
}: {
  control: Control<T>;
  nombre: Path<T>;
}) {
  return (
    <CampoOpciones
      control={control}
      nombre={nombre}
      etiqueta="¿Quién puso el dinero?"
      opciones={APORTES}
      segmentado
    />
  );
}
