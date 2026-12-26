import { router, useLocalSearchParams } from 'expo-router';

import { AvisosDesactivados } from '@/components/avisos-desactivados';
import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { FijosPendientes } from '@/components/fijos-pendientes';
import { Segmentos } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { fijosPendientes } from '@/lib/calculos';
import { useFijos } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { iconoDeCategoria } from '@/lib/iconos';
import { AMBITOS } from '@/lib/listas';
import type { Ambito } from '@/lib/tipos';

export default function GastosFijos() {
  const { ambito = 'PERSONAL' } = useLocalSearchParams<{ ambito?: Ambito }>();
  const fijos = useFijos();

  return (
    <Pantalla>
      <Segmentos
        opciones={AMBITOS}
        valor={ambito}
        onCambio={(nuevo) => router.setParams({ ambito: nuevo })}
      />
      <AvisosDesactivados texto="Da permiso para avisarte un día antes y el día del pago." />
      <Boton
        titulo="Agregar gasto fijo"
        icono="add"
        onPress={() => router.push({ pathname: '/fijo', params: { ambito } })}
      />
      <Consulta consulta={fijos}>
        {(todos) => {
          const lista = todos.filter(({ hogar_id }) => !!hogar_id === (ambito === 'HOGAR'));
          const pendientes = fijosPendientes(lista, new Date());
          return (
            <>
              <Tarjeta titulo="Por pagar" icono="event">
                {pendientes.length === 0 ? (
                  <Vacio icono="task-alt">No hay gastos fijos por pagar.</Vacio>
                ) : (
                  <Nota>Toca un gasto cuando lo pagues.</Nota>
                )}
                <FijosPendientes pendientes={pendientes} />
              </Tarjeta>
              {lista.length > 0 && (
                <Tarjeta titulo="Todos los gastos fijos" icono="receipt-long" orden={1}>
                  {lista.map(({ id, nombre, categoria, monto, dia }) => (
                    <Fila
                      key={id}
                      icono={iconoDeCategoria(categoria ?? 'Hogar')}
                      titulo={nombre}
                      detalle={`El ${dia} de cada mes. Toca para editar.`}
                      valor={formatoPesos(monto)}
                      onPress={() => router.push({ pathname: '/fijo', params: { id } })}
                    />
                  ))}
                </Tarjeta>
              )}
              <Nota>Te avisamos un día antes y el día del pago, a las 9:00 a. m.</Nota>
              <Nota>
                {ambito === 'HOGAR'
                  ? 'Los ve y los puede pagar cualquier miembro. Al pagarlos se reparten como los demás gastos del hogar.'
                  : 'Solo los ves tú. Al pagarlos se registran en tus finanzas.'}
              </Nota>
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}
