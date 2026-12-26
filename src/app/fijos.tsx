import { router, useLocalSearchParams } from 'expo-router';

import { AvisosDesactivados } from '@/components/avisos-desactivados';
import { Boton } from '@/components/boton';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { FijosPendientes } from '@/components/fijos-pendientes';
import { Segmentos } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Nota, Tarjeta, Vacio } from '@/components/tarjeta';
import { ambitoDe, fijosPendientes } from '@/lib/calculos';
import { useFijos } from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { iconoDeCategoria } from '@/lib/iconos';
import { AMBITOS } from '@/lib/listas';
import type { Ambito } from '@/lib/tipos';

const TEXTOS: Record<Ambito, Record<'agregar' | 'pendientes' | 'vacio' | 'todos' | 'nota', string>> = {
  INGRESO: {
    agregar: 'Agregar ingreso fijo',
    pendientes: 'Por recibir',
    vacio: 'No hay ingresos fijos por recibir.',
    todos: 'Todos los ingresos fijos',
    nota: 'Solo los ves tú. Suman en tus finanzas cuando los marcas como recibidos. Si te pagan por quincena, agrega uno por cada pago.',
  },
  PERSONAL: {
    agregar: 'Agregar gasto fijo',
    pendientes: 'Por pagar',
    vacio: 'No hay gastos fijos por pagar.',
    todos: 'Todos los gastos fijos',
    nota: 'Solo los ves tú. Al pagarlos se registran en tus finanzas.',
  },
  HOGAR: {
    agregar: 'Agregar gasto fijo',
    pendientes: 'Por pagar',
    vacio: 'No hay gastos fijos por pagar.',
    todos: 'Todos los gastos fijos',
    nota: 'Los ve y los puede pagar cualquier miembro. Al pagarlos se reparten como los demás gastos del hogar.',
  },
};

export default function Fijos() {
  const { ambito = 'PERSONAL' } = useLocalSearchParams<{ ambito?: Ambito }>();
  const fijos = useFijos();
  const textos = TEXTOS[ambito];
  const esIngreso = ambito === 'INGRESO';

  return (
    <Pantalla>
      <Segmentos
        opciones={AMBITOS}
        valor={ambito}
        onCambio={(nuevo) => router.setParams({ ambito: nuevo })}
      />
      <AvisosDesactivados
        texto={
          esIngreso
            ? 'Da permiso para avisarte el día en que debe llegar el dinero.'
            : 'Da permiso para avisarte un día antes y el día del pago.'
        }
      />
      <Boton
        titulo={textos.agregar}
        icono="add"
        onPress={() => router.push({ pathname: '/fijo', params: { ambito } })}
      />
      <Consulta consulta={fijos}>
        {(todos) => {
          const lista = todos.filter((fijo) => ambitoDe(fijo) === ambito);
          const pendientes = fijosPendientes(lista, new Date());
          return (
            <>
              <Tarjeta titulo={textos.pendientes} icono="event">
                {pendientes.length === 0 ? (
                  <Vacio icono="task-alt">{textos.vacio}</Vacio>
                ) : (
                  <Nota>
                    {esIngreso
                      ? 'Toca un ingreso cuando lo recibas.'
                      : 'Toca un gasto cuando lo pagues.'}
                  </Nota>
                )}
                <FijosPendientes pendientes={pendientes} />
              </Tarjeta>
              {lista.length > 0 && (
                <Tarjeta titulo={textos.todos} icono="receipt-long" orden={1}>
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
              <Nota>
                {esIngreso
                  ? 'Te avisamos el día en que debe llegar, a las 9:00 a. m.'
                  : 'Te avisamos un día antes y el día del pago, a las 9:00 a. m.'}
              </Nota>
              <Nota>{textos.nota}</Nota>
            </>
          );
        }}
      </Consulta>
    </Pantalla>
  );
}
