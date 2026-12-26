import { router } from 'expo-router';

import { Fila } from '@/components/fila';
import type { FijoPendiente } from '@/lib/calculos';
import { formatoPesos } from '@/lib/dinero';
import { deFechaIso, formatoFecha, hoy, nombreMes } from '@/lib/fechas';

export function FijosPendientes({ pendientes }: { pendientes: FijoPendiente[] }) {
  return pendientes.map(({ fijo, mes, vence }) => {
    const esIngreso = fijo.tipo === 'INGRESO';
    const vencido = vence < hoy();
    const cuando = esIngreso
      ? vencido
        ? 'Debía llegar'
        : 'Llega'
      : vencido
        ? 'Venció'
        : 'Vence';
    return (
      <Fila
        key={`${fijo.id}-${mes}`}
        icono={vencido && !esIngreso ? 'error' : 'schedule'}
        tono={vencido && !esIngreso ? 'negativo' : 'normal'}
        titulo={fijo.nombre}
        detalle={[
          `${nombreMes(deFechaIso(mes))} · ${fijo.hogar_id ? 'Hogar' : esIngreso ? 'Ingreso' : 'Personal'}`,
          `${cuando} el ${formatoFecha(vence)}`,
        ].join('\n')}
        valor={formatoPesos(fijo.monto)}
        onPress={() => router.push({ pathname: '/pagar-fijo', params: { id: fijo.id, mes } })}
      />
    );
  });
}
