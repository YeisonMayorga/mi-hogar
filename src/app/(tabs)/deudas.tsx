import { router } from 'expo-router';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { useDeudas, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha } from '@/lib/fechas';
import type { Deuda } from '@/lib/tipos';

const FILTROS = [
  { valor: 'PENDIENTES', texto: 'Pendientes' },
  { valor: 'PAGADAS', texto: 'Pagadas' },
] as const;

export default function Deudas() {
  const usuarioId = useUsuarioId();
  const deudas = useDeudas();
  const { nombreDe } = usePerfiles();
  const [filtro, setFiltro] = useState<'PENDIENTES' | 'PAGADAS'>('PENDIENTES');

  function seccion(titulo: string, lista: Deuda[], tono: 'positivo' | 'negativo') {
    return (
      <Tarjeta titulo={titulo}>
        {filtro === 'PENDIENTES' && (
          <Dato
            etiqueta="Total"
            valor={formatoPesos(lista.reduce((suma, { saldo }) => suma + saldo, 0))}
            tono={tono}
          />
        )}
        {lista.length === 0 && <Nota>No hay nada aquí.</Nota>}
        {lista.map((deuda) => {
          const otro = deuda.acreedor_id === usuarioId ? deuda.deudor_id : deuda.acreedor_id;
          return (
            <Fila
              key={deuda.id}
              titulo={deuda.nombre_externo ?? nombreDe(otro)}
              detalle={`${deuda.concepto}\n${formatoFecha(deuda.fecha)}`}
              valor={formatoPesos(filtro === 'PENDIENTES' ? deuda.saldo : deuda.monto_total)}
              onPress={() => router.push({ pathname: '/deuda/[id]', params: { id: deuda.id } })}
            />
          );
        })}
      </Tarjeta>
    );
  }

  return (
    <Pantalla>
      <Boton titulo="Registrar deuda o préstamo" onPress={() => router.push('/nueva-deuda')} />
      <Opciones opciones={FILTROS} valor={filtro} onCambio={setFiltro} />
      <Consulta consulta={deudas}>
        {(todas) => {
          const lista = todas.filter(({ saldo }) =>
            filtro === 'PENDIENTES' ? saldo > 0 : saldo <= 0,
          );
          return (
            <>
              {seccion(
                'Debo',
                lista.filter((d) => d.deudor_id === usuarioId),
                'negativo',
              )}
              {seccion(
                'Me deben',
                lista.filter((d) => d.acreedor_id === usuarioId),
                'positivo',
              )}
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}
