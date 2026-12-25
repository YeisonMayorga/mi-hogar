import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { confirmar } from '@/components/confirmar';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
import { balance } from '@/lib/calculos';
import { colores } from '@/lib/colores';
import { borrar, useAccion, useMovimientos } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { formatoFecha, nombreMes } from '@/lib/fechas';

export default function Finanzas() {
  const [mes, setMes] = useState(() => {
    const ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  });
  const movimientos = useMovimientos(mes);
  const eliminar = useAccion((id: string) =>
    borrar('movimiento', id, 'Este movimiento ya no existe.'),
  );

  const cambiarMes = (meses: number) =>
    setMes((previo) => new Date(previo.getFullYear(), previo.getMonth() + meses, 1));

  return (
    <Pantalla>
      <View style={styles.mes}>
        <BotonTexto titulo="Anterior" onPress={() => cambiarMes(-1)} />
        <Text accessibilityLiveRegion="polite" style={styles.nombreMes}>
          {nombreMes(mes)}
        </Text>
        <BotonTexto titulo="Siguiente" onPress={() => cambiarMes(1)} />
      </View>

      <Boton titulo="Registrar movimiento" onPress={() => router.push('/nuevo-movimiento')} />
      <BotonTexto titulo="Metas de ahorro" onPress={() => router.push('/metas')} />

      <Consulta consulta={movimientos}>
        {(lista) => {
          const { ingresos, egresos, total } = balance(lista);
          return (
            <>
              <Tarjeta titulo="Balance del mes">
                <Dato etiqueta="Ingresos" valor={formatoPesos(ingresos)} />
                <Dato etiqueta="Egresos" valor={formatoPesos(egresos)} />
                <Dato
                  etiqueta="Balance"
                  valor={formatoPesos(total)}
                  tono={total < 0 ? 'negativo' : 'positivo'}
                />
              </Tarjeta>
              <Tarjeta titulo="Movimientos">
                {lista.length === 0 && <Nota>No hay movimientos este mes.</Nota>}
                {lista.map(({ id, tipo, categoria, monto, fecha }) => (
                  <Fila
                    key={id}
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
  mes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nombreMes: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    color: colores.texto,
  },
});
