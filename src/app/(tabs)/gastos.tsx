import { router } from 'expo-router';

import { Boton } from '@/components/boton';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta } from '@/components/tarjeta';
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
import { formatoFecha } from '@/lib/fechas';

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

  return (
    <Pantalla>
      <Boton titulo="Registrar gasto" onPress={() => router.push('/nuevo-gasto')} />
      <Tarjeta titulo="Gastos del hogar">
        <Consulta consulta={gastos}>
          {(lista) => (
            <>
              {lista.length === 0 && <Nota>Aún no hay gastos compartidos.</Nota>}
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
