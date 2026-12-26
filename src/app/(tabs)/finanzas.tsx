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
import { Tarjeta, Vacio } from '@/components/tarjeta';
import { balance, egresosPorCategoria } from '@/lib/calculos';
import { borrar, useAccion, useMovimientos } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha, nombreMes } from '@/lib/fechas';
import { iconoDeCategoria } from '@/lib/iconos';

export default function Finanzas() {
  const [mes, setMes] = useState(() => {
    const ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  });
  const movimientos = useMovimientos(mes);
  const eliminar = useAccion((id: string) =>
    borrar('movimiento', id, 'Este movimiento ya no existe.'),
  );
  const resumen = movimientos.data && balance(movimientos.data);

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
      <BotonTexto titulo="Metas de ahorro" icono="savings" onPress={() => router.push('/metas')} />

      <Consulta consulta={movimientos}>
        {(lista) => {
          const categorias = egresosPorCategoria(lista);
          return (
            <>
              {categorias.length > 0 && (
                <Tarjeta titulo="En qué se fue tu dinero" icono="bar-chart">
                  <BarrasHorizontales datos={categorias} />
                </Tarjeta>
              )}
              <Tarjeta titulo="Movimientos" icono="swap-vert" orden={1}>
                {lista.length === 0 && (
                  <Vacio icono="account-balance-wallet">No hay movimientos este mes.</Vacio>
                )}
                {lista.map(({ id, tipo, categoria, monto, fecha }) => (
                  <Fila
                    key={id}
                    icono={iconoDeCategoria(categoria)}
                    titulo={categoria}
                    detalle={formatoFecha(fecha)}
                    valor={formatoPesos(tipo === 'INGRESO' ? monto : -monto)}
                    tono={tipo === 'INGRESO' ? 'positivo' : 'negativo'}
                    onBorrar={() =>
                      confirmar(
                        '¿Borrar el movimiento?',
                        `${categoria}: ${formatoPesos(monto)}`,
                        'Borrar',
                        () => eliminar.mutateAsync(id),
                      )
                    }
                  />
                ))}
              </Tarjeta>
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  meses: {
    flexDirection: 'row',
    gap: 8,
  },
});
