import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { BotonRedondo, Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { BarrasHorizontales } from '@/components/graficas';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { TarjetaDisponible } from '@/components/tarjeta-disponible';
import { balance, egresosDelHogar, egresosPorCategoria } from '@/lib/calculos';
import { borrar, useAccion, useMovimientos, useMovimientosHogar } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha, nombreMes } from '@/lib/fechas';
import { iconoDeCategoria } from '@/lib/iconos';
import type { Movimiento, MovimientoHogar } from '@/lib/tipos';

export default function Finanzas() {
  const [mes, setMes] = useState(() => {
    const ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  });
  const movimientos = useMovimientos(mes);
  const delHogar = useMovimientosHogar(mes);
  const resumen =
    movimientos.data &&
    delHogar.data &&
    balance([...movimientos.data, ...egresosDelHogar(delHogar.data)]);

  const cambiarMes = (meses: number) =>
    setMes((previo) => new Date(previo.getFullYear(), previo.getMonth() + meses, 1));

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo="Mis finanzas"
          accion={
            <View style={styles.meses}>
              <BotonRedondo
                icono="chevron-left"
                etiqueta="Mes anterior"
                onPress={() => cambiarMes(-1)}
              />
              <BotonRedondo
                icono="chevron-right"
                etiqueta="Mes siguiente"
                onPress={() => cambiarMes(1)}
              />
            </View>
          }
          etiqueta={`Balance: ${nombreMes(mes)}`}
          valor={resumen?.total}
        >
          <Indicador
            icono="south-west"
            etiqueta="Ingresos"
            valor={resumen && formatoPesos(resumen.ingresos)}
          />
          <Indicador
            icono="north-east"
            etiqueta="Egresos"
            valor={resumen && formatoPesos(resumen.egresos)}
          />
        </Encabezado>
      }
    >
      <Boton
        titulo="Registrar movimiento"
        icono="add"
        onPress={() => router.push('/nuevo-movimiento')}
      />
      <BotonTexto
        titulo="Ingresos y gastos fijos"
        icono="event-repeat"
        onPress={() => router.push('/fijos')}
      />
      <BotonTexto titulo="Metas de ahorro" icono="savings" onPress={() => router.push('/metas')} />

      <TarjetaDisponible mes={mes} />

      <Consulta consulta={movimientos}>
        {(propios) => (
          <Consulta consulta={delHogar}>
            {(hogar) => <Detalle propios={propios} hogar={hogar} />}
          </Consulta>
        )}
      </Consulta>
    </Pantalla>
  );
}

function Detalle({ propios, hogar }: { propios: Movimiento[]; hogar: MovimientoHogar[] }) {
  const eliminar = useAccion((id: string) =>
    borrar('movimiento', id, 'Este movimiento ya no existe.'),
  );
  const categorias = egresosPorCategoria([...propios, ...egresosDelHogar(hogar)]);
  const filas = [
    ...hogar.map((gasto) => ({ fecha: gasto.fecha, fila: filaDelHogar(gasto) })),
    ...propios.map((movimiento) => ({ fecha: movimiento.fecha, fila: filaPropia(movimiento) })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));

  function filaPropia({ id, tipo, categoria, descripcion, monto, fecha }: Movimiento) {
    return (
      <Fila
        key={id}
        icono={iconoDeCategoria(categoria)}
        titulo={descripcion ?? categoria}
        detalle={descripcion ? `${formatoFecha(fecha)} · ${categoria}` : formatoFecha(fecha)}
        valor={formatoPesos(tipo === 'INGRESO' ? monto : -monto)}
        tono={tipo === 'INGRESO' ? 'positivo' : 'negativo'}
        onBorrar={() =>
          confirmar(
            '¿Borrar el movimiento?',
            `${descripcion ?? categoria}: ${formatoPesos(monto)}`,
            'Borrar',
            () => eliminar.mutateAsync(id),
          )
        }
      />
    );
  }

  return (
    <>
      {categorias.length > 0 && (
        <Tarjeta titulo="En qué se fue tu dinero" icono="bar-chart">
          <BarrasHorizontales datos={categorias} />
        </Tarjeta>
      )}
      <Tarjeta titulo="Movimientos" icono="swap-vert" orden={1}>
        {filas.length === 0 && (
          <Vacio icono="account-balance-wallet">No hay movimientos este mes.</Vacio>
        )}
        {filas.map(({ fila }) => fila)}
        {hogar.some(({ pendiente, te_deben }) => pendiente > 0 || te_deben > 0) && (
          <Nota>Lo pendiente de pago y lo que te deben no suma en tu balance.</Nota>
        )}
      </Tarjeta>
    </>
  );
}

// Los gastos del hogar se borran desde Hogar; aquí se abre su deuda o el historial
function filaDelHogar(gasto: MovimientoHogar) {
  const { id, descripcion, fecha, total, mi_parte, pague_yo, saldado } = gasto;
  const { deuda_id, pendiente, te_deben } = gasto;
  const detalle = [
    `${formatoFecha(fecha)} · Hogar`,
    `Tu parte de ${formatoPesos(total)}`,
    pendiente > 0 && `Pendiente de pago: ${formatoPesos(pendiente)}`,
    te_deben > 0 && `Te deben: ${formatoPesos(te_deben)}`,
    saldado ? 'Pagado entre todos' : !pague_yo && pendiente === 0 && 'Pagado',
  ]
    .filter(Boolean)
    .join('\n');
  return (
    <Fila
      key={id}
      icono={pendiente > 0 ? 'schedule' : iconoDeCategoria('Hogar')}
      titulo={descripcion}
      detalle={detalle}
      valor={formatoPesos(-mi_parte)}
      tono={pendiente > 0 ? 'normal' : 'negativo'}
      onPress={() => {
        if (deuda_id) router.push({ pathname: '/deuda/[id]', params: { id: deuda_id } });
        else router.push('/gastos');
      }}
    />
  );
}

const styles = StyleSheet.create({
  meses: {
    flexDirection: 'row',
    gap: 8,
  },
});
