import { router } from 'expo-router';

import { Acciones } from '@/components/acciones';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { BotonRedondo, Encabezado, Indicador } from '@/components/encabezado';
import { FijosPendientes } from '@/components/fijos-pendientes';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta, Vacio } from '@/components/tarjeta';
import { TarjetaDisponible } from '@/components/tarjeta-disponible';
import { balance, egresosDelHogar, fijosPendientes } from '@/lib/calculos';
import {
  useDisponible,
  useFijos,
  useHogar,
  useMovimientos,
  useMovimientosHogar,
  usePerfiles,
  useRecordatorios,
  useUsuarioId,
} from '@/lib/consultas';
import { formatoPesos } from '@/lib/dinero';
import { aFechaIso, formatoFecha, nombreMes, proximasFechas } from '@/lib/fechas';

const ACCIONES = [
  {
    titulo: 'Nuevo movimiento',
    icono: 'swap-vert',
    onPress: () => router.push('/nuevo-movimiento'),
  },
  { titulo: 'Nuevo gasto', icono: 'add-shopping-cart', onPress: () => router.push('/nuevo-gasto') },
  { titulo: 'Metas de ahorro', icono: 'savings', onPress: () => router.push('/metas') },
  {
    titulo: 'Avisos de pago',
    icono: 'notifications',
    onPress: () => router.push('/recordatorios'),
  },
  { titulo: 'Balance general', icono: 'pie-chart', onPress: () => router.push('/balance') },
  { titulo: 'Simulador de créditos', icono: 'calculate', onPress: () => router.push('/simulador') },
  { titulo: 'Miembros e invitar', icono: 'group-add', onPress: () => router.push('/miembros') },
  { titulo: 'Ajustes y PIN', icono: 'lock', onPress: () => router.push('/ajustes') },
] as const;

export default function Inicio() {
  const usuarioId = useUsuarioId();
  const hogar = useHogar();
  const ahora = new Date();
  const movimientos = useMovimientos(ahora);
  const delHogar = useMovimientosHogar(ahora);
  const recordatorios = useRecordatorios();
  const dinero = useDisponible(ahora);
  const pendientes = fijosPendientes(useFijos().data ?? [], ahora);
  const porRecibir = pendientes.filter(({ fijo }) => fijo.tipo === 'INGRESO');
  const porPagar = pendientes.filter(({ fijo }) => fijo.tipo === 'EGRESO');
  const { data: perfiles } = usePerfiles();

  const nombre = perfiles
    ?.find(({ id }) => id === usuarioId)
    ?.nombre.trim()
    .split(/\s+/)[0];
  const resumen =
    movimientos.data &&
    delHogar.data &&
    balance([...movimientos.data, ...egresosDelHogar(delHogar.data)]);
  const conError =
    (movimientos.error && !movimientos.data) || (delHogar.error && !delHogar.data);

  return (
    <Pantalla
      encabezado={
        <Encabezado
          titulo={nombre ? `Hola, ${nombre}` : 'Hola'}
          subtitulo={hogar.data?.hogar.nombre}
          accion={
            <BotonRedondo
              icono="settings"
              etiqueta="Abrir ajustes"
              onPress={() => router.push('/ajustes')}
            />
          }
          etiqueta={dinero.data ? 'Disponible hoy' : `Mi balance: ${nombreMes(ahora)}`}
          // Mientras carga no se muestra el balance, para que la cifra no cambie de significado
          valor={dinero.isLoading ? undefined : (dinero.data?.disponible ?? resumen?.total)}
        >
          <Indicador
            icono="south-west"
            etiqueta="Ingresos del mes"
            valor={resumen && formatoPesos(resumen.ingresos)}
          />
          <Indicador
            icono="north-east"
            etiqueta="Egresos del mes"
            valor={resumen && formatoPesos(resumen.egresos)}
          />
        </Encabezado>
      }
    >
      <Acciones acciones={ACCIONES} />

      {conError && (
        <Tarjeta titulo="Mis finanzas">
          {movimientos.error && !movimientos.data ? (
            <Consulta consulta={movimientos}>{() => null}</Consulta>
          ) : (
            <Consulta consulta={delHogar}>{() => null}</Consulta>
          )}
        </Tarjeta>
      )}

      <TarjetaDisponible mes={ahora} />

      {porRecibir.length > 0 && (
        <Tarjeta titulo="Ingresos fijos por recibir" icono="payments" orden={1}>
          <FijosPendientes pendientes={porRecibir} />
        </Tarjeta>
      )}

      {porPagar.length > 0 && (
        <Tarjeta titulo="Gastos fijos por pagar" icono="event-repeat" orden={1}>
          <FijosPendientes pendientes={porPagar} />
        </Tarjeta>
      )}

      <Tarjeta titulo="Próximos pagos" icono="event" orden={2}>
        <Consulta consulta={recordatorios}>
          {(lista) => {
            const proximos = lista
              .filter((recordatorio) => recordatorio.activo)
              .flatMap(({ id, titulo, proxima_fecha, frecuencia }) =>
                proximasFechas(new Date(proxima_fecha), frecuencia, ahora, 1).map((fecha) => ({
                  id,
                  titulo,
                  fecha,
                })),
              )
              .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
              .slice(0, 3);
            if (proximos.length === 0) {
              return <Vacio icono="event-available">No tienes pagos programados.</Vacio>;
            }
            return proximos.map(({ id, titulo, fecha }) => (
              <Fila
                key={id}
                icono="notifications-active"
                titulo={titulo}
                detalle={formatoFecha(aFechaIso(fecha))}
              />
            ));
          }}
        </Consulta>
        <BotonTexto titulo="Ver recordatorios" onPress={() => router.push('/recordatorios')} />
      </Tarjeta>
    </Pantalla>
  );
}
