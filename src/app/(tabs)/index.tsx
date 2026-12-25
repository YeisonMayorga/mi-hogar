import { router } from 'expo-router';

import { BotonTexto } from '@/components/boton-texto';
import { Consulta } from '@/components/consulta';
import { Fila } from '@/components/fila';
import { Pantalla } from '@/components/pantalla';
import { Dato, Nota, Tarjeta } from '@/components/tarjeta';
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

export default function Inicio() {
  const usuarioId = useUsuarioId();
  const hogar = useHogar();
  const movimientos = useMovimientos(new Date());
  const deudas = useDeudas();
  const recordatorios = useRecordatorios();
  const { nombreDe } = usePerfiles();

  return (
    <Pantalla>
      <Tarjeta titulo={hogar.data?.hogar.nombre}>
        <BotonTexto titulo="Ver hogar e invitar" onPress={() => router.push('/hogar')} />
        <BotonTexto titulo="Ajustes y PIN" onPress={() => router.push('/ajustes')} />
      </Tarjeta>

      <Tarjeta titulo={`Mis finanzas: ${nombreMes(new Date())}`}>
        <Consulta consulta={movimientos}>
          {(lista) => {
            const { ingresos, egresos, total } = balance(lista);
            return (
              <>
                <Dato etiqueta="Ingresos" valor={formatoPesos(ingresos)} />
                <Dato etiqueta="Egresos" valor={formatoPesos(egresos)} />
                <Dato
                  etiqueta="Balance"
                  valor={formatoPesos(total)}
                  tono={total < 0 ? 'negativo' : 'positivo'}
                />
              </>
            );
          }}
        </Consulta>
      </Tarjeta>

      <Tarjeta titulo="Herramientas">
        <BotonTexto titulo="Balance general" onPress={() => router.push('/balance')} />
        <BotonTexto titulo="Simulador de créditos" onPress={() => router.push('/simulador')} />
      </Tarjeta>

      <Tarjeta titulo="Cuentas con mi hogar">
        <Consulta consulta={deudas}>
          {(lista) => {
            const saldos = saldosPorPersona(lista, usuarioId);
            if (saldos.length === 0) return <Nota>Estás a paz y salvo.</Nota>;
            return saldos.map(({ id, saldo }) => (
              <Dato
                key={id}
                etiqueta={saldo > 0 ? `${nombreDe(id)} te debe` : `Le debes a ${nombreDe(id)}`}
                valor={formatoPesos(Math.abs(saldo))}
                tono={saldo > 0 ? 'positivo' : 'negativo'}
              />
            ));
          }}
        </Consulta>
      </Tarjeta>

      <Tarjeta titulo="Próximos pagos">
        <Consulta consulta={recordatorios}>
          {(lista) => {
            const ahora = new Date();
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
            if (proximos.length === 0) return <Nota>No tienes pagos programados.</Nota>;
            return proximos.map(({ id, titulo, fecha }) => (
              <Fila key={id} titulo={titulo} detalle={formatoFecha(aFechaIso(fecha))} />
            ));
          }}
        </Consulta>
        <BotonTexto titulo="Ver recordatorios" onPress={() => router.push('/recordatorios')} />
      </Tarjeta>
    </Pantalla>
  );
}
