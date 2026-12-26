import { router } from 'expo-router';

import { Fila } from '@/components/fila';
import type { FijoPendiente } from '@/lib/calculos';
import { formatoPesos } from '@/lib/dinero';
import { deFechaIso, formatoFecha, hoy, nombreMes } from '@/lib/fechas';

export function FijosPendientes({ pendientes }: { pendientes: FijoPendiente[] }) {
  return pendientes.map(({ fijo, mes, vence }) => {
    const vencido = vence < hoy();
    return (
      <Fila
        key={`${fijo.id}-${mes}`}
        icono={vencido ? 'error' : 'schedule'}
        tono={vencido ? 'negativo' : 'normal'}
        titulo={fijo.nombre}
        detalle={[
          `${nombreMes(deFechaIso(mes))} · ${fijo.hogar_id ? 'Hogar' : 'Personal'}`,
          `${vencido ? 'Venció' : 'Vence'} el ${formatoFecha(vence)}`,
        ].join('\n')}
        valor={formatoPesos(fijo.monto)}
        onPress={() => router.push({ pathname: '/pagar-fijo', params: { id: fijo.id, mes } })}
      />
    );
  });
}
