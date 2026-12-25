import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { BotonTexto } from '@/components/boton-texto';
import { Nota } from '@/components/tarjeta';
import { colores } from '@/lib/colores';
import { mensajeError } from '@/lib/errores';

type Props<T> = {
  consulta: Pick<UseQueryResult<T>, 'data' | 'error' | 'refetch'>;
  children: (datos: T) => ReactNode;
};

export function Consulta<T>({ consulta, children }: Props<T>) {
  if (consulta.data !== undefined) return children(consulta.data);
  if (consulta.error) {
    return (
      <>
        <Nota>{mensajeError(consulta.error)}</Nota>
        <BotonTexto titulo="Reintentar" onPress={() => consulta.refetch()} />
      </>
    );
  }
  return <ActivityIndicator accessibilityLabel="Cargando" color={colores.primario} />;
}
