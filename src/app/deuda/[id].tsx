import { router, useLocalSearchParams } from 'expo-router';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { BarraAvance } from '@/components/graficas';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { cuotasPagadas } from '@/lib/calculos';
import {
  borrar,
  datos,
  useAccion,
  useDeuda,
  usePerfiles,
  useUsuarioId,
} from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha, hoy } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';
import { useVolver } from '@/lib/volver';

export default function DetalleDeuda() {
  const volver = useVolver();
  const { id } = useLocalSearchParams<{ id: string }>();
  const usuarioId = useUsuarioId();
  const consulta = useDeuda(id);
  const { nombreDe } = usePerfiles();
  const borrarAbono = useAccion((abonoId: string) =>
    borrar('abono', abonoId, 'Solo puede borrarlo quien lo registró.'),
  );
  const pagarTodo = useAccion((saldo: number) =>
    datos(supabase.from('abono').insert({ deuda_id: id, monto: saldo, fecha: hoy() })),
  );
  const borrarDeuda = useAccion(() =>
    borrar('deuda', id, 'No se puede borrar: ya tiene abonos o la registró otra persona.'),
  );

  return (
    <Pantalla>
      <Consulta consulta={consulta}>
        {(detalle) => {
          if (!detalle) return <Nota>Esta deuda ya no existe.</Nota>;
          const { deuda, cuotas, abonos } = detalle;
          const debo = deuda.deudor_id === usuarioId;
          const otro = deuda.nombre_externo ?? nombreDe(debo ? deuda.acreedor_id : deuda.deudor_id);
          const pagadas = cuotasPagadas(cuotas, deuda.monto_total - deuda.saldo);
          return (
            <>
              <Tarjeta titulo={deuda.concepto} icono="handshake">
                <BarraAvance proporcion={1 - deuda.saldo / deuda.monto_total} />
                <Dato etiqueta={debo ? 'Le debes a' : 'Te debe'} valor={otro} />
                <Dato etiqueta="Fecha" valor={formatoFecha(deuda.fecha)} />
                <Dato etiqueta="Monto total" valor={formatoPesos(deuda.monto_total)} />
                <Dato
                  etiqueta="Saldo pendiente"
                  valor={formatoPesos(deuda.saldo)}
                  tono={deuda.saldo > 0 && debo ? 'negativo' : 'positivo'}
                />
                {deuda.parte_gasto_id && <Nota>Viene de un gasto del hogar.</Nota>}
              </Tarjeta>

              {deuda.saldo > 0 && (
                <>
                  <Boton
                    titulo="Marcar como pagada"
                    icono="check"
                    cargando={pagarTodo.isPending}
                    onPress={() =>
                      confirmar(
                        '¿Marcar como pagada?',
                        `Se registra un abono de ${formatoPesos(deuda.saldo)} con fecha de hoy.`,
                        'Marcar',
                        () => pagarTodo.mutateAsync(deuda.saldo),
                        { icono: 'check-circle', peligro: false },
                      )
                    }
                  />
                  <BotonTexto
                    titulo="Registrar un abono parcial"
                    icono="add"
                    onPress={() => router.push({ pathname: '/abonar/[id]', params: { id } })}
                  />
                </>
              )}

              {cuotas.length > 0 && (
                <Tarjeta titulo="Plan de pagos" icono="event" orden={1}>
                  {cuotas.map((cuota) => {
                    const pagada = pagadas.has(cuota.id);
                    const vencida = !pagada && cuota.vence < hoy();
                    const estado = pagada ? 'Pagada' : vencida ? 'Vencida' : 'Pendiente';
                    return (
                      <Fila
                        key={cuota.id}
                        icono={pagada ? 'check-circle' : vencida ? 'error' : 'schedule'}
                        titulo={`Cuota ${cuota.numero}: ${estado}`}
                        detalle={`Vence el ${formatoFecha(cuota.vence)}`}
                        valor={formatoPesos(cuota.monto)}
                        tono={pagada ? 'positivo' : vencida ? 'negativo' : 'normal'}
                      />
                    );
                  })}
                </Tarjeta>
              )}

              <Tarjeta titulo="Abonos" icono="history" orden={2}>
                {abonos.length === 0 && <Vacio icono="payments">Aún no hay abonos.</Vacio>}
                {abonos.map((abono) => (
                  <Fila
                    key={abono.id}
                    icono="payments"
                    titulo={formatoPesos(abono.monto)}
                    detalle={`${formatoFecha(abono.fecha)}\nRegistró: ${nombreDe(abono.creado_por)}`}
                    onBorrar={
                      abono.creado_por === usuarioId
                        ? () =>
                            confirmar(
                              '¿Borrar el abono?',
                              'El saldo pendiente volverá a subir.',
                              'Borrar',
                              () => borrarAbono.mutateAsync(abono.id),
                            )
                        : undefined
                    }
                  />
                ))}
              </Tarjeta>

              {deuda.creado_por === usuarioId && !deuda.parte_gasto_id && abonos.length === 0 && (
                <BotonTexto
                  titulo="Borrar deuda"
                  icono="delete-outline"
                  peligro
                  onPress={() =>
                    confirmar(
                      '¿Borrar la deuda?',
                      'También se borrarán sus cuotas y recordatorios.',
                      'Borrar',
                      async () => {
                        await borrarDeuda.mutateAsync();
                        volver();
                      },
                    )
                  }
                />
              )}
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}
