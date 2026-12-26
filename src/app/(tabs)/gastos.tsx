import { router } from 'expo-router';

import { Boton } from '@/components/boton';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import {
  borrar,
  LIMITE_GASTOS,
  useAccion,
  useGastos,
  useHogar,
  usePerfiles,
  useUsuarioId,
} from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha, hoy, nombreMes } from '@/lib/fechas';

export default function Gastos() {
  const usuarioId = useUsuarioId();
  const { data: datosHogar } = useHogar();
  const { nombreDe } = usePerfiles();
  const gastos = useGastos(datosHogar?.hogar.id);
  const eliminar = useAccion((id: string) =>
    borrar('gasto_hogar', id, 'No se puede borrar: ya tiene abonos o lo registró otra persona.'),
  );

  const perfilDe = (miembroId: string) =>
    datosHogar?.miembros.find((miembro) => miembro.id === miembroId)?.perfil_id;

  const delMes = gastos.data?.filter(({ fecha }) => fecha.startsWith(hoy().slice(0, 7)));
  const total = delMes?.reduce((suma, { monto }) => suma + monto, 0);
  const miTotal = delMes
    ?.flatMap((gasto) => gasto.parte_gasto)
    .filter((parte) => perfilDe(parte.miembro_id) === usuarioId)
    .reduce((suma, { monto }) => suma + monto, 0);

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo="Gastos del hogar"
          subtitulo={datosHogar?.hogar.nombre}
          etiqueta={`Total: ${nombreMes(new Date())}`}
          valor={total}
        >
          <Indicador
            icono="person"
            etiqueta="Tu parte"
            valor={miTotal === undefined ? undefined : formatoPesos(miTotal)}
          />
          <Indicador
            icono="receipt-long"
            etiqueta="Gastos"
            valor={delMes && String(delMes.length)}
          />
        </Encabezado>
      }
    >
      <Boton titulo="Registrar gasto" icono="add" onPress={() => router.push('/nuevo-gasto')} />
      <Tarjeta titulo="Historial" icono="receipt-long">
        <Consulta consulta={gastos}>
          {(lista) => (
            <>
              {lista.length === 0 && (
                <Vacio icono="shopping-cart">Aún no hay gastos compartidos.</Vacio>
              )}
              {lista.map((gasto) => {
                const pagador = perfilDe(gasto.pagado_por);
                const miParte = gasto.parte_gasto.find(
                  (parte) => perfilDe(parte.miembro_id) === usuarioId,
                );
                const detalle = [
                  formatoFecha(gasto.fecha),
                  pagador === usuarioId ? 'Pagaste tú' : `Pagó ${nombreDe(pagador)}`,
                  miParte ? `Tu parte: ${formatoPesos(miParte.monto)}` : 'No te corresponde parte',
                ].join('\n');
                return (
                  <Fila
                    key={gasto.id}
                    persona={nombreDe(pagador)}
                    titulo={gasto.descripcion}
                    detalle={detalle}
                    valor={formatoPesos(gasto.monto)}
                    onBorrar={
                      gasto.creado_por === usuarioId
                        ? () =>
                            confirmar(
                              '¿Borrar el gasto?',
                              'También se borrarán las deudas que generó.',
                              'Borrar',
                              () => eliminar.mutateAsync(gasto.id),
                            )
                        : undefined
                    }
                  />
                );
              })}
              {lista.length === LIMITE_GASTOS && (
                <Nota>Se muestran los últimos {LIMITE_GASTOS} gastos.</Nota>
              )}
            </>
          )}
        </Consulta>
      </Tarjeta>
    </Pantalla>
  );
}
