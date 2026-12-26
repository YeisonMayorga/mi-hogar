import { router } from 'expo-router';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { Segmentos } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Dato, Tarjeta, Vacio } from '@/components/tarjeta';
import { balanceGeneral } from '@/lib/calculos';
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
      <Tarjeta
        titulo={titulo}
        icono={tono === 'positivo' ? 'south-west' : 'north-east'}
        orden={tono === 'positivo' ? 1 : 0}
      >
        {filtro === 'PENDIENTES' && (
          <Dato
            etiqueta="Total"
            valor={formatoPesos(lista.reduce((suma, { saldo }) => suma + saldo, 0))}
            tono={tono}
          />
        )}
        {lista.length === 0 && <Vacio icono="task-alt">No hay nada aquí.</Vacio>}
        {lista.map((deuda) => {
          const otro = deuda.acreedor_id === usuarioId ? deuda.deudor_id : deuda.acreedor_id;
          return (
            <Fila
              key={deuda.id}
              persona={deuda.nombre_externo ?? nombreDe(otro)}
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

  const resumen = deudas.data && balanceGeneral([], deudas.data, usuarioId);

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo="Deudas y préstamos"
          etiqueta="Lo que te deben menos lo que debes"
          valor={resumen?.patrimonio}
        >
          <Indicador
            icono="south-west"
            etiqueta="Me deben"
            valor={resumen && formatoPesos(resumen.porCobrar)}
          />
          <Indicador
            icono="north-east"
            etiqueta="Debo"
            valor={resumen && formatoPesos(resumen.pasivos)}
          />
        </Encabezado>
      }
    >
      <Boton
        titulo="Registrar deuda o préstamo"
        icono="add"
        onPress={() => router.push('/nueva-deuda')}
      />
      <Segmentos opciones={FILTROS} valor={filtro} onCambio={setFiltro} />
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
