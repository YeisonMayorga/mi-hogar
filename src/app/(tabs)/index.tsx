import { router } from 'expo-router';

import { Acciones } from '@/components/acciones';
import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { BotonRedondo, Encabezado, Indicador } from '@/components/encabezado';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta, Vacio } from '@/components/tarjeta';
import { balance, saldosPorPersona } from '@/lib/calculos';
import {
  useDeudas,
  useHogar,
  useMovimientos,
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
  { titulo: 'Mi hogar e invitar', icono: 'group-add', onPress: () => router.push('/hogar') },
  { titulo: 'Ajustes y PIN', icono: 'lock', onPress: () => router.push('/ajustes') },
] as const;

export default function Inicio() {
  const usuarioId = useUsuarioId();
  const hogar = useHogar();
  const ahora = new Date();
  const movimientos = useMovimientos(ahora);
  const deudas = useDeudas();
  const recordatorios = useRecordatorios();
  const { data: perfiles, nombreDe } = usePerfiles();

  const nombre = perfiles
    ?.find(({ id }) => id === usuarioId)
    ?.nombre.trim()
    .split(/\s+/)[0];
  const resumen = movimientos.data && balance(movimientos.data);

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
          etiqueta={`Mi balance: ${nombreMes(ahora)}`}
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
      <Acciones acciones={ACCIONES} />

      {movimientos.error && !resumen && (
        <Tarjeta titulo="Mis finanzas">
          <Consulta consulta={movimientos}>{() => null}</Consulta>
        </Tarjeta>
      )}

      <Tarjeta titulo="Cuentas con mi hogar" icono="groups" orden={1}>
        <Consulta consulta={deudas}>
          {(lista) => {
            const saldos = saldosPorPersona(lista, usuarioId);
            if (saldos.length === 0) return <Vacio icono="verified">Estás a paz y salvo.</Vacio>;
            return saldos.map(({ id, saldo }) => (
              <Fila
                key={id}
                persona={nombreDe(id)}
                titulo={saldo > 0 ? `${nombreDe(id)} te debe` : `Le debes a ${nombreDe(id)}`}
                valor={formatoPesos(Math.abs(saldo))}
                tono={saldo > 0 ? 'positivo' : 'negativo'}
              />
            ));
          }}
        </Consulta>
      </Tarjeta>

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
