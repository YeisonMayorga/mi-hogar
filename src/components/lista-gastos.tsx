import { confirmar } from '@/components/confirmar';
import { Fila } from '@/components/fila';
import { Vacio } from '@/components/tarjeta';
import { borrar, useAccion, useHogar, usePerfiles, useUsuarioId } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha } from '@/lib/fechas';
import type { Gasto } from '@/lib/tipos';

export function ListaGastos({ gastos }: { gastos: Gasto[] }) {
  const usuarioId = useUsuarioId();
  const { data: datosHogar } = useHogar();
  const { nombreDe } = usePerfiles();
  const eliminar = useAccion((id: string) =>
    borrar('gasto_hogar', id, 'No se puede borrar: ya tiene abonos o lo registró otra persona.'),
  );

  const perfilDe = (miembroId: string) =>
    datosHogar?.miembros.find((miembro) => miembro.id === miembroId)?.perfil_id;

  if (gastos.length === 0) {
    return <Vacio icono="shopping-cart">Aún no hay gastos del hogar.</Vacio>;
  }

  return gastos.map((gasto) => {
    const pagador = perfilDe(gasto.pagado_por);
    const miParte = gasto.parte_gasto.find((parte) => perfilDe(parte.miembro_id) === usuarioId);
    const detalle = [
      formatoFecha(gasto.fecha),
      gasto.saldado
        ? 'Pagado entre todos'
        : pagador === usuarioId
          ? 'Pagaste tú'
          : `Pagó ${nombreDe(pagador)}`,
      miParte ? `Tu parte: ${formatoPesos(miParte.monto)}` : 'No te corresponde parte',
    ].join('\n');
    return (
      <Fila
        key={gasto.id}
        icono={gasto.saldado ? 'groups' : undefined}
        persona={gasto.saldado ? undefined : nombreDe(pagador)}
        titulo={gasto.descripcion}
        detalle={detalle}
        valor={formatoPesos(gasto.monto)}
        onBorrar={
          gasto.creado_por === usuarioId
            ? () =>
                confirmar(
                  '¿Borrar el gasto?',
                  'También se borrará de las finanzas de cada uno, junto con las deudas que generó.',
                  'Borrar',
                  () => eliminar.mutateAsync(gasto.id),
                )
            : undefined
        }
      />
    );
  });
}
