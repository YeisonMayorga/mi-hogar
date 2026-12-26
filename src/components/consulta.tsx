import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { BotonTexto } from '@/components/boton-texto';
import { Esqueleto } from '@/components/esqueleto';
import { Vacio } from '@/components/tarjeta';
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
        <Vacio icono="cloud-off">{mensajeError(consulta.error)}</Vacio>
        <BotonTexto titulo="Reintentar" icono="refresh" onPress={() => consulta.refetch()} />
      </>
    );
  }
  return <Esqueleto />;
}
